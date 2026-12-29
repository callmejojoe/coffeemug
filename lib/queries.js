import { cacheLife, cacheTag } from "next/cache";
import { and, desc, eq, gt, inArray, ne } from "drizzle-orm";
import { db } from "@/db";
import { orders, products, slugRedirects } from "@/db/schema";
import { normalizeProductImages } from "./images";
import { isReceiptToken, toReceipt } from "./receipt";

export { normalizeProductImages };

function serializeProduct(row) {
  return {
    ...row,
    createdAt: row.createdAt ? row.createdAt.toISOString() : null,
    images: normalizeProductImages(row.images, row.title || ""),
    tags: Array.isArray(row.tags) ? row.tags : [],
    variants: Array.isArray(row.variants) ? row.variants : [],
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
    .where(and(eq(products.status, "available"), gt(products.stock, 0)))
    .orderBy(desc(products.createdAt));

  return rows.map(serializeProduct);
}

// Sold listings are included, so links to them keep working. Drafts are not.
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
    .where(and(eq(products.slug, slug), ne(products.status, "draft")))
    .limit(1);

  return row ? serializeProduct(row) : null;
}

// The slug a listing uses now, given one it had before a rename. Null if there
// is no such listing for shoppers to see.
export async function getRenamedSlug(slug) {
  const [row] = await db
    .select({ slug: products.slug })
    .from(slugRedirects)
    .innerJoin(products, eq(products.id, slugRedirects.productId))
    .where(and(eq(slugRedirects.slug, slug), ne(products.status, "draft")))
    .limit(1);

  return row?.slug || null;
}

// Live rows for the slugs in a cart, as a Map keyed by the slug asked for. A
// cart filled before a rename still finds its listing.
export async function findProductsBySlugs(slugs) {
  const [current, renamed] = await Promise.all([
    db.select().from(products).where(inArray(products.slug, slugs)),
    db
      .select({ oldSlug: slugRedirects.slug, product: products })
      .from(slugRedirects)
      .innerJoin(products, eq(products.id, slugRedirects.productId))
      .where(inArray(slugRedirects.slug, slugs)),
  ]);

  return new Map([
    ...renamed.map(({ oldSlug, product }) => [oldSlug, product]),
    ...current.map((product) => [product.slug, product]),
  ]);
}

// Null unless the token belongs to a paid order. Never cached, so the receipt
// is gone as soon as the order is cancelled or deleted.
export async function getReceipt(token) {
  if (!isReceiptToken(token)) return null;
  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.receiptToken, token))
    .limit(1);
  return toReceipt(order);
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
        eq(products.status, "available"),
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
