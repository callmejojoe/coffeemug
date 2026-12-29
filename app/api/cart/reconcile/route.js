import { NextResponse } from "next/server";
import { parseCartItems } from "@/lib/cart-input";
import { isUnlimitedStock } from "@/lib/constants";
import { normalizeProductImages } from "@/lib/images";
import { findProductsBySlugs } from "@/lib/queries";
import { findChoice, variantFields } from "@/lib/variants";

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
      const { qty: requestedQty, ...ids } = entry; // slug, and variantId if any
      const row = bySlug.get(entry.slug);
      if (!row || row.status === "draft") {
        return { ...ids, status: "deleted", requestedQty };
      }

      const images = normalizeProductImages(row.images, row.title || "");
      const coverUrl = images[0]?.url || "";
      const choice = findChoice(row, entry.variantId);
      const { priceMinor, stock } = choice || row;

      // "changed": the listing has gained options, or lost the chosen one.
      if (row.status !== "available" || stock <= 0 || !choice) {
        const isGone = row.status !== "available" || row.stock <= 0;
        return {
          ...ids,
          status: isGone || choice ? "unavailable" : "changed",
          title: row.title,
          priceMinor,
          image: coverUrl,
          stock,
          requestedQty,
        };
      }

      const clampedQty = isUnlimitedStock(stock)
        ? requestedQty
        : Math.min(requestedQty, stock);

      return {
        ...ids,
        ...variantFields(choice),
        status: "available",
        title: row.title,
        priceMinor,
        image: coverUrl,
        stock,
        qty: Math.max(1, clampedQty),
        clamped: clampedQty < requestedQty,
        requestedQty,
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
