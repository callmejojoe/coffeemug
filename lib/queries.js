import { cacheLife, cacheTag } from "next/cache";
import { and, desc, eq, gt, ne } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import { normalizeProductImages } from "./images";

export { normalizeProductImages };

function serializeProduct(row) {
  return {
    ...row,
    createdAt: row.createdAt ? row.createdAt.toISOString() : null,
    images: normalizeProductImages(row.images, row.title || ""),
    tags: Array.isArray(row.tags) ? row.tags : [],
  };
}

export async function getAvailableProducts() {
  "use cache";
  cacheLife({
    stale: 60,
    revalidate: 60,
    expire: 300,
  });
  cacheTag("products");

  const rows = await db
    .select()
    .from(products)
    .where(and(eq(products.isActive, true), gt(products.stock, 0)))
    .orderBy(desc(products.createdAt));

  return rows.map(serializeProduct);
}

export async function getProductBySlug(slug) {
  "use cache";
  cacheLife({
    stale: 60,
    revalidate: 60,
    expire: 300,
  });
  cacheTag("products", `product-${slug}`);

  const [row] = await db
    .select()
    .from(products)
    .where(and(eq(products.slug, slug), eq(products.isActive, true)))
    .limit(1);

  return row ? serializeProduct(row) : null;
}

export async function getRelatedProducts(currentProduct, limit = 8) {
  "use cache";
  cacheLife({
    stale: 60,
    revalidate: 60,
    expire: 300,
  });
  cacheTag("products");

  const rows = await db
    .select()
    .from(products)
    .where(
      and(
        eq(products.isActive, true),
        gt(products.stock, 0),
        ne(products.slug, currentProduct.slug)
      )
    )
    .orderBy(desc(products.createdAt));

  const currentTags = new Set(currentProduct.tags || []);
  const serialized = rows.map(serializeProduct);

  serialized.sort((a, b) => {
    const aMatches = (a.tags || []).filter((t) => currentTags.has(t)).length;
    const bMatches = (b.tags || []).filter((t) => currentTags.has(t)).length;
    return bMatches - aMatches;
  });

  return serialized.slice(0, limit);
}
