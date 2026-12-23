import { NextResponse } from "next/server";
import { inArray } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import { normalizeProductImages } from "@/lib/images";

export async function POST(request) {
  try {
    const body = await request.json();
    const rawItems = Array.isArray(body) ? body : body?.items;

    if (!Array.isArray(rawItems)) {
      return NextResponse.json(
        { error: "Invalid cart payload" },
        { status: 400 }
      );
    }

    const normalizedInput = rawItems
      .filter((item) => item && typeof item.slug === "string" && item.slug.trim())
      .map((item) => ({
        slug: item.slug.trim(),
        qty: Math.max(1, Math.floor(Number(item.qty) || 1)),
      }));

    if (normalizedInput.length === 0) {
      return NextResponse.json({ items: [] });
    }

    const slugs = Array.from(new Set(normalizedInput.map((item) => item.slug)));
    const rows = await db
      .select()
      .from(products)
      .where(inArray(products.slug, slugs));

    const bySlug = new Map(rows.map((row) => [row.slug, row]));

    const reconciled = normalizedInput.map((entry) => {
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
          currency: row.currency || "NGN",
          image: coverUrl,
          stock,
          requestedQty: entry.qty,
        };
      }

      const isUnlimited = stock >= 200000;
      const clampedQty = isUnlimited ? entry.qty : Math.min(entry.qty, stock);

      return {
        slug: row.slug,
        status: "available",
        title: row.title,
        priceMinor: row.priceMinor,
        currency: row.currency || "NGN",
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
