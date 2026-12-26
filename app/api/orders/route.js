import { createHash, randomInt } from "node:crypto";
import { after, NextResponse } from "next/server";
import { and, desc, eq, gt, sql } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { parseCartItems } from "@/lib/cart-input";
import { sendOrderAlert } from "@/lib/order-alert";
import { buildOrder, parseCustomer } from "@/lib/order-items";
import { findProductsBySlugs } from "@/lib/queries";
import { isRateLimited } from "@/lib/rate-limit";
import { getAllSettings } from "@/lib/settings";
import { siteOrigin } from "@/lib/site";
import { passesBotCheck } from "@/lib/turnstile";
import { buildWhatsAppOrderUrl } from "@/lib/whatsapp";

// Generous, because many people on one mobile network can share an address.
const ORDER_LIMIT = { max: 10, seconds: 10 * 60 };

// No 0/O or 1/I/L, so a code can be read aloud or retyped without mistakes.
const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

function createOrderCode() {
  let code = "ORD-";
  for (let i = 0; i < 6; i += 1) {
    code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  }
  return code;
}

// Saves the order, unless the same person sent the same thing in the last two
// minutes. Then it returns that order again: { orderCode, isNew: false }.
async function saveOrder(values) {
  return db.transaction(async (tx) => {
    // Makes a double tap wait for the first order instead of racing it.
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${values.fingerprint}, 0))`
    );
    const [repeat] = await tx
      .select({ orderCode: orders.orderCode })
      .from(orders)
      .where(
        and(
          eq(orders.fingerprint, values.fingerprint),
          eq(orders.status, "pending"),
          gt(orders.createdAt, sql`now() - interval '2 minutes'`)
        )
      )
      .orderBy(desc(orders.id))
      .limit(1);
    if (repeat) return { ...repeat, isNew: false };

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const [saved] = await tx
        .insert(orders)
        .values({ ...values, orderCode: createOrderCode() })
        .onConflictDoNothing({ target: orders.orderCode })
        .returning({ orderCode: orders.orderCode });
      if (saved) return { ...saved, isNew: true };
    }
    throw new Error("Could not generate a unique order code");
  });
}

function fail(error, status, extra) {
  return NextResponse.json({ error, ...extra }, { status });
}

export async function POST(request) {
  const body = await request.json().catch(() => null);
  const { items: requested, error } = parseCartItems(body);
  if (error) return fail(error, 400);
  if (requested.length === 0) return fail("There is nothing to order.", 400);

  const { customer, errors, isValid } = parseCustomer(body.customer);
  if (!isValid) return fail(Object.values(errors)[0], 400);

  try {
    if (await isRateLimited(request, "orders", ORDER_LIMIT)) {
      return fail(
        "Too many orders in a short time. Please wait a few minutes and try again.",
        429
      );
    }

    const settings = await getAllSettings();
    if (!settings.whatsappNumber) {
      return fail(
        "This store can't take WhatsApp orders yet. Please check back soon.",
        503
      );
    }

    const bySlug = await findProductsBySlugs(
      requested.map((item) => item.slug)
    );
    const { items, totalMinor, ...problem } = buildOrder(requested, bySlug);
    if (problem.error) return fail(problem.error, problem.status);

    // The shopper has to agree to the total that gets saved.
    if (body.expectedTotalMinor !== totalMinor) {
      return fail("The total has changed.", 409, {
        code: "total_changed",
        totalMinor,
        items,
      });
    }

    if (!(await passesBotCheck(body.botToken))) {
      return fail("Could not confirm you're human. Please try again.", 403);
    }

    const { orderCode, isNew } = await saveOrder({
      channel: "whatsapp",
      customerName: customer.name,
      customerPhone: customer.phone,
      deliveryNote: customer.note || null,
      itemsSnapshot: items,
      totalMinor,
      fingerprint: createHash("sha256")
        .update(JSON.stringify([customer, items]))
        .digest("base64url"),
    });

    const origin = siteOrigin(request.url);
    if (isNew) {
      after(() =>
        sendOrderAlert({
          orderCode,
          customerName: customer.name,
          items,
          totalMinor,
          siteOrigin: origin,
        })
      );
    }

    return NextResponse.json({
      orderCode,
      totalMinor,
      whatsappUrl: buildWhatsAppOrderUrl({
        number: settings.whatsappNumber,
        storeName: settings.storeName,
        orderCode,
        customer,
        items,
        totalMinor,
        siteOrigin: origin,
      }),
    });
  } catch (cause) {
    console.error("Could not save order", cause);
    return fail("Could not place your order right now. Please try again.", 500);
  }
}
