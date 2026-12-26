import { NextResponse } from "next/server";
import { inArray } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import { parseCartItems } from "@/lib/cart-input";
import { isUnlimitedStock } from "@/lib/constants";
import { normalizeProductImages } from "@/lib/images";

export async function POST(request) {
  try {
    const { items, error } = parseCartItems(
      await request.json().catch(() => null)
    );
    if (error) {
      return NextResponse.json({ error }, { status: 400 });
    }

    if (items.length === 0) {
      return NextResponse.json({ items: [] });
    }

    const slugs = items.map((item) => item.slug);
    const rows = await db
      .select()
      .from(products)
      .where(inArray(products.slug, slugs));

    const bySlug = new Map(rows.map((row) => [row.slug, row]));

    const reconciled = items.map((entry) => {
      const row = bySlug.get(entry.slug);
      if (!row) {
        return {
          slug: entry.slug,
          status: "deleted",
          requestedQty: entry.qty,
        };
      }

      const images = normalizeProductImages(row.images, row.title || "");
      const coverUrl = images[0]?.url || "";
      const stock = Number(row.stock) || 0;

      if (!row.isActive || stock <= 0) {
        return {
          slug: row.slug,
          status: "unavailable",
          title: row.title,
          priceMinor: row.priceMinor,
          image: coverUrl,
          stock,
          requestedQty: entry.qty,
        };
      }

      const clampedQty = isUnlimitedStock(stock)
        ? entry.qty
        : Math.min(entry.qty, stock);

      return {
        slug: row.slug,
        status: "available",
        title: row.title,
        priceMinor: row.priceMinor,
        image: coverUrl,
        stock,
        qty: Math.max(1, clampedQty),
        clamped: clampedQty < entry.qty,
        requestedQty: entry.qty,
      };
    });

    return NextResponse.json({ items: reconciled });
  } catch {
    return NextResponse.json(
      { error: "Unable to verify cart items right now" },
      { status: 500 }
    );
  }
}
