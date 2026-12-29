"use server";

import { randomUUID } from "node:crypto";
import { updateTag } from "next/cache";
import { after } from "next/server";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { products, slugRedirects } from "@/db/schema";
import { PRODUCT_STATUSES } from "@/lib/constants";
import { deleteUnusedImages } from "@/lib/cloudinary";
import { imageUrlError } from "@/lib/images";
import {
  PRICE_ERROR,
  STOCK_ERROR,
  mergeVariants,
  parsePrice,
  parseStock,
  parseVariants,
} from "@/lib/listing-input";
import { serializeAdminProduct } from "./queries";
import { requireAdmin } from "@/lib/require-admin";
import { variantColumns } from "@/lib/variants";

const newId = () => randomUUID().slice(0, 8);

function formatActionError(error, fallback) {
  const causeMsg = error?.cause?.message;
  const msg = error?.message;
  if (causeMsg && msg && !msg.includes(causeMsg)) {
    return `${causeMsg} — ${msg}`;
  }
  return causeMsg || msg || fallback;
}

function slugify(value) {
  const cleaned = String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "listing";
}

async function ensureUniqueSlug(baseSlug, excludeId = null) {
  let candidate = baseSlug;
  let suffix = 2;

  while (true) {
    const condition = excludeId
      ? and(eq(products.slug, candidate), ne(products.id, excludeId))
      : eq(products.slug, candidate);

    const [existing] = await db
      .select({ id: products.id })
      .from(products)
      .where(condition)
      .limit(1);

    // Old links still point at this one's previous owner, so leave it alone.
    const [redirect] = await db
      .select({ productId: slugRedirects.productId })
      .from(slugRedirects)
      .where(eq(slugRedirects.slug, candidate))
      .limit(1);
    const isTaken = existing || (redirect && redirect.productId !== excludeId);

    if (!isTaken) return candidate;
    candidate = `${baseSlug}-${suffix}`;
    suffix += 1;
  }
}

function normalizeTags(rawTags) {
  if (!Array.isArray(rawTags)) return [];
  const seen = new Set();
  const result = [];
  for (const tag of rawTags) {
    if (typeof tag !== "string") continue;
    const cleaned = tag.trim().toLowerCase();
    if (!cleaned || seen.has(cleaned)) continue;
    seen.add(cleaned);
    result.push(cleaned);
  }
  return result;
}

export async function saveProductAction(payload) {
  await requireAdmin();

  try {
    const isEdit = Boolean(payload?.id);
    const id = isEdit ? Number(payload.id) : null;

    if (isEdit && (!Number.isInteger(id) || id <= 0)) {
      return { ok: false, error: "Invalid listing ID." };
    }

    const fieldErrors = {};

    const title =
      typeof payload?.title === "string" ? payload.title.trim() : "";
    if (!title) {
      fieldErrors.title = "Title is required.";
    }

    const { variants, error: variantsError } = parseVariants(payload?.variants);
    if (variantsError) fieldErrors.variants = variantsError;

    // With options, these two are worked out from them instead.
    const hasVariants = variants.length > 0 || Boolean(variantsError);
    const priceMinor = parsePrice(payload?.price);
    const stock = parseStock(payload?.stock);
    if (!hasVariants && priceMinor === null) fieldErrors.price = PRICE_ERROR;
    if (!hasVariants && stock === null) fieldErrors.stock = STOCK_ERROR;

    const rawImages = Array.isArray(payload?.images) ? payload.images : [];
    const cleanedImages = [];
    for (const entry of rawImages) {
      const url =
        typeof entry === "string"
          ? entry.trim()
          : typeof entry?.url === "string"
            ? entry.url.trim()
            : "";
      if (!url) continue;
      const imageError = imageUrlError(url);
      if (imageError) {
        fieldErrors.images = imageError;
        break;
      }
      cleanedImages.push(url);
    }

    if (Object.keys(fieldErrors).length > 0) {
      return {
        ok: false,
        error: "Please fix the highlighted fields.",
        fieldErrors,
      };
    }

    const description =
      typeof payload?.description === "string" && payload.description.trim()
        ? payload.description.trim()
        : null;
    const tags = normalizeTags(payload?.tags);
    const status = PRODUCT_STATUSES.includes(payload?.status)
      ? payload.status
      : "draft";
    const values = {
      title,
      description,
      priceMinor,
      stock,
      status,
      isActive: status === "available",
      images: cleanedImages,
      tags,
      variants: [],
    };
    // Orders change the stock too, so an untouched number may be out of date.
    if (isEdit && payload.keepStock) delete values.stock;

    const requestedSlug =
      typeof payload?.slug === "string" && payload.slug.trim()
        ? slugify(payload.slug)
        : slugify(title);

    let finalSlug = requestedSlug;
    if (isEdit && typeof payload?.slug === "string" && payload.slug.trim()) {
      const [conflict] = await db
        .select({ id: products.id })
        .from(products)
        .where(and(eq(products.slug, requestedSlug), ne(products.id, id)))
        .limit(1);
      if (conflict) {
        return {
          ok: false,
          error: "That URL slug is already used by another listing.",
          fieldErrors: { slug: "Slug is already in use." },
        };
      }

      // Taking it over would send that listing's shared links to this one.
      const [oldLink] = await db
        .select({ title: products.title })
        .from(slugRedirects)
        .innerJoin(products, eq(products.id, slugRedirects.productId))
        .where(
          and(eq(slugRedirects.slug, requestedSlug), ne(products.id, id))
        )
        .limit(1);
      if (oldLink) {
        return {
          ok: false,
          error: "That URL slug is an old link to another listing.",
          fieldErrors: {
            slug: `Old links to "${oldLink.title}" still use this slug. Pick another.`,
          },
        };
      }
    } else {
      finalSlug = await ensureUniqueSlug(requestedSlug, id);
    }

    let previousSlug = null;
    let savedRow;
    if (isEdit) {
      const [existing] = await db
        .select({
          id: products.id,
          slug: products.slug,
          images: products.images,
        })
        .from(products)
        .where(eq(products.id, id))
        .limit(1);

      if (!existing) {
        return { ok: false, error: "Listing not found." };
      }
      previousSlug = existing.slug;

      const updated = await db.transaction(async (tx) => {
        if (hasVariants) {
          // Locked, so an order can't change the stock in between.
          const [saved] = await tx
            .select({ variants: products.variants })
            .from(products)
            .where(eq(products.id, id))
            .for("update");
          const merged = mergeVariants(variants, saved?.variants || [], newId);
          Object.assign(values, variantColumns(merged));
        }
        const [row] = await tx
          .update(products)
          .set({ slug: finalSlug, ...values })
          .where(eq(products.id, id))
          .returning();

        if (row && previousSlug !== finalSlug) {
          await tx
            .delete(slugRedirects)
            .where(eq(slugRedirects.slug, finalSlug));
          await tx
            .insert(slugRedirects)
            .values({ slug: previousSlug, productId: id })
            .onConflictDoUpdate({
              target: slugRedirects.slug,
              set: { productId: id },
            });
        }
        return row;
      });

      if (!updated) {
        return { ok: false, error: "Listing not found." };
      }
      savedRow = updated;
      after(() => deleteUnusedImages(existing.images));
    } else {
      if (hasVariants) {
        Object.assign(
          values,
          variantColumns(mergeVariants(variants, [], newId))
        );
      }
      const [inserted] = await db
        .insert(products)
        .values({ slug: finalSlug, ...values })
        .returning();
      savedRow = inserted;
    }

    updateTag("products");
    updateTag(`product-${savedRow.slug}`);
    if (previousSlug && previousSlug !== savedRow.slug) {
      updateTag(`product-${previousSlug}`);
    }

    return {
      ok: true,
      product: serializeAdminProduct(savedRow),
    };
  } catch (error) {
    return {
      ok: false,
      error: formatActionError(error, "Failed to save listing."),
    };
  }
}

export async function setProductStatusAction(id, status) {
  await requireAdmin();

  try {
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return { ok: false, error: "Invalid listing ID." };
    }
    if (!PRODUCT_STATUSES.includes(status)) {
      return { ok: false, error: "Unknown status." };
    }

    // Stock is left alone, so marking something sold and then available again
    // doesn't lose or invent a count.
    const [updated] = await db
      .update(products)
      .set({ status, isActive: status === "available" })
      .where(eq(products.id, numericId))
      .returning();

    if (!updated) {
      return { ok: false, error: "Listing not found." };
    }

    updateTag("products");
    updateTag(`product-${updated.slug}`);

    return {
      ok: true,
      product: serializeAdminProduct(updated),
    };
  } catch (error) {
    return {
      ok: false,
      error: formatActionError(error, "Failed to update listing status."),
    };
  }
}

export async function deleteProductAction(id) {
  await requireAdmin();

  try {
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return { ok: false, error: "Invalid listing ID." };
    }

    const [deleted] = await db
      .delete(products)
      .where(eq(products.id, numericId))
      .returning();

    if (!deleted) {
      return { ok: false, error: "Listing not found." };
    }

    updateTag("products");
    updateTag(`product-${deleted.slug}`);
    after(() => deleteUnusedImages(deleted.images));

    return {
      ok: true,
      deletedId: numericId,
    };
  } catch (error) {
    return {
      ok: false,
      error: formatActionError(error, "Failed to delete listing."),
    };
  }
}

// For uploads made in a form that was then cancelled, or removed before saving.
export async function discardUploadsAction(urls) {
  await requireAdmin();
  if (Array.isArray(urls)) await deleteUnusedImages(urls);
}
