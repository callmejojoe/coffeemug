import { desc } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import { normalizeProductImages } from "@/lib/images";

export function serializeAdminProduct(row) {
  return {
    ...row,
    createdAt: row.createdAt ? row.createdAt.toISOString() : null,
    images: normalizeProductImages(row.images, row.title || ""),
    tags: Array.isArray(row.tags) ? row.tags : [],
    variants: Array.isArray(row.variants) ? row.variants : [],
  };
}

export async function getAdminProducts() {
  const rows = await db
    .select()
    .from(products)
    .orderBy(desc(products.createdAt), desc(products.id));

  return rows.map(serializeAdminProduct);
}
