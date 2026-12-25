"use server";

import { updateTag } from "next/cache";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import { isValidImageUrl } from "@/lib/images";
import { serializeAdminProduct } from "./queries";
import { requireAdmin } from "@/lib/require-admin";

const SERVICE_UNLIMITED_STOCK = 200000;
const MAX_PG_INT = 2147483647;
const ALLOWED_CURRENCIES = new Set(["NGN", "USD", "GBP", "EUR"]);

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

    if (!existing) return candidate;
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

    const title = typeof payload?.title === "string" ? payload.title.trim() : "";
    if (!title) {
      fieldErrors.title = "Title is required.";
    }

    const rawPrice =
      payload?.price === undefined || payload?.price === null
        ? ""
        : String(payload.price).trim();
    const parsedPrice = Number(rawPrice);
    if (
      !rawPrice ||
      !Number.isFinite(parsedPrice) ||
      parsedPrice < 0 ||
      Math.round(parsedPrice * 100) > MAX_PG_INT
    ) {
      fieldErrors.price = "Enter a valid price (0 or greater).";
    }

    const rawStock =
      payload?.stock === undefined || payload?.stock === null
        ? ""
        : String(payload.stock).trim();
    let stock = SERVICE_UNLIMITED_STOCK;
    if (rawStock !== "") {
      const parsedStock = Number(rawStock);
      if (
        !Number.isInteger(parsedStock) ||
        parsedStock < 0 ||
        parsedStock > MAX_PG_INT
      ) {
        fieldErrors.stock =
          "Stock must be a whole number (0 or greater), or blank for services.";
      } else {
        stock = parsedStock;
      }
    }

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
      if (!isValidImageUrl(url)) {
        fieldErrors.images =
          "Every image URL must be a valid https://, http://, or /path URL.";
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

    const currency = ALLOWED_CURRENCIES.has(payload?.currency)
      ? payload.currency
      : "NGN";
    const priceMinor = Math.round(parsedPrice * 100);
    const description =
      typeof payload?.description === "string" && payload.description.trim()
        ? payload.description.trim()
        : null;
    const tags = normalizeTags(payload?.tags);
    const isActive =
      typeof payload?.isActive === "boolean" ? payload.isActive : true;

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
    } else {
      finalSlug = await ensureUniqueSlug(requestedSlug, id);
    }

    let previousSlug = null;
    let savedRow;
    if (isEdit) {
      const [existing] = await db
        .select({ id: products.id, slug: products.slug })
        .from(products)
        .where(eq(products.id, id))
        .limit(1);

      if (!existing) {
        return { ok: false, error: "Listing not found." };
      }
      previousSlug = existing.slug;

      const [updated] = await db
        .update(products)
        .set({
          slug: finalSlug,
          title,
          description,
          priceMinor,
          currency,
          stock,
          isActive,
          images: cleanedImages,
          tags,
        })
        .where(eq(products.id, id))
        .returning();

      if (!updated) {
        return { ok: false, error: "Listing not found." };
      }
      savedRow = updated;
    } else {
      const [inserted] = await db
        .insert(products)
        .values({
          slug: finalSlug,
          title,
          description,
          priceMinor,
          currency,
          stock,
          isActive,
          images: cleanedImages,
          tags,
        })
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

export async function toggleProductSoldAction(id, markSold) {
  await requireAdmin();

  try {
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return { ok: false, error: "Invalid listing ID." };
    }

    const [existing] = await db
      .select()
      .from(products)
      .where(eq(products.id, numericId))
      .limit(1);

    if (!existing) {
      return { ok: false, error: "Listing not found." };
    }

    const nextIsActive = !markSold;
    const nextStock =
      nextIsActive && Number(existing.stock) <= 0 ? 1 : existing.stock;

    const [updated] = await db
      .update(products)
      .set({
        isActive: nextIsActive,
        stock: nextStock,
      })
      .where(eq(products.id, numericId))
      .returning();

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
