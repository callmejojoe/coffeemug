import { NextResponse } from "next/server";
import { parseCartItems } from "@/lib/cart-input";
import { isUnlimitedStock } from "@/lib/constants";
import { normalizeProductImages } from "@/lib/images";
import { findProductsBySlugs } from "@/lib/queries";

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

    const bySlug = await findProductsBySlugs(items.map((item) => item.slug));

    const reconciled = items.map((entry) => {
      const row = bySlug.get(entry.slug);
      if (!row || row.status === "draft") {
        return {
          slug: entry.slug,
          status: "deleted",
          requestedQty: entry.qty,
        };
      }

      const images = normalizeProductImages(row.images, row.title || "");
      const coverUrl = images[0]?.url || "";
      const stock = Number(row.stock) || 0;

      if (row.status !== "available" || stock <= 0) {
        return {
          slug: entry.slug,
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
        slug: entry.slug,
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
