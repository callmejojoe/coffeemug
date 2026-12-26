import { randomInt } from "node:crypto";
import { NextResponse } from "next/server";
import { inArray } from "drizzle-orm";
import { db } from "@/db";
import { orders, products } from "@/db/schema";
import { parseCartItems } from "@/lib/cart-input";
import { MAX_PG_INT, isUnlimitedStock } from "@/lib/constants";
import { getAllSettings } from "@/lib/settings";
import { buildWhatsAppOrderUrl } from "@/lib/whatsapp";

// No 0/O or 1/I/L, so a code can be read aloud or retyped without mistakes.
const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

function createOrderCode() {
  let code = "ORD-";
  for (let i = 0; i < 6; i += 1) {
    code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  }
  return code;
}

async function insertOrder(values) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const [saved] = await db
      .insert(orders)
      .values({ ...values, orderCode: createOrderCode() })
      .onConflictDoNothing({ target: orders.orderCode })
      .returning({ orderCode: orders.orderCode });
    if (saved) return saved.orderCode;
  }
  throw new Error("Could not generate a unique order code");
}

function fail(error, status) {
  return NextResponse.json({ error }, { status });
}

export async function POST(request) {
  const { items, error } = parseCartItems(
    await request.json().catch(() => null)
  );
  if (error) return fail(error, 400);
  if (items.length === 0) return fail("There is nothing to order.", 400);

  try {
    const settings = await getAllSettings();
    if (!settings.whatsappNumber) {
      return fail(
        "This store can't take WhatsApp orders yet. Please check back soon.",
        503
      );
    }

    const rows = await db
      .select()
      .from(products)
      .where(
        inArray(
          products.slug,
          items.map((item) => item.slug)
        )
      );
    const bySlug = new Map(rows.map((row) => [row.slug, row]));

    const orderItems = [];
    for (const { slug, qty } of items) {
      const product = bySlug.get(slug);
      if (!product || !product.isActive || product.stock <= 0) {
        return fail(
          `${product?.title || "One of these listings"} is no longer available.`,
          409
        );
      }
      if (!isUnlimitedStock(product.stock) && qty > product.stock) {
        return fail(
          `Only ${product.stock} of ${product.title} left in stock.`,
          409
        );
      }
      orderItems.push({
        slug,
        title: product.title,
        priceMinor: product.priceMinor,
        qty,
      });
    }

    const totalMinor = orderItems.reduce(
      (sum, item) => sum + item.priceMinor * item.qty,
      0
    );
    if (totalMinor > MAX_PG_INT) {
      return fail("This order is too large to place online.", 400);
    }

    const orderCode = await insertOrder({
      channel: "whatsapp",
      itemsSnapshot: orderItems,
      totalMinor,
    });

    return NextResponse.json({
      orderCode,
      totalMinor,
      whatsappUrl: buildWhatsAppOrderUrl({
        number: settings.whatsappNumber,
        storeName: settings.storeName,
        orderCode,
        items: orderItems,
        totalMinor,
        siteOrigin: new URL(process.env.BETTER_AUTH_URL || request.url).origin,
      }),
    });
  } catch (cause) {
    console.error("Could not save order", cause);
    return fail("Could not place your order right now. Please try again.", 500);
  }
}
