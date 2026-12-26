"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { MAX_PG_INT, ORDER_STATUSES } from "@/lib/constants";
import { orderTotalMinor } from "@/lib/order-items";
import { requireAdmin } from "@/lib/require-admin";

const NOT_FOUND = { ok: false, error: "Order not found." };

function failed(action, error) {
  console.error(`Could not ${action} the order`, error);
  return { ok: false, error: `Could not ${action} the order. Try again.` };
}

export async function updateOrderStatusAction(id, status) {
  await requireAdmin();

  if (!Number.isInteger(id) || !ORDER_STATUSES.includes(status)) {
    return { ok: false, error: "Invalid order update." };
  }

  try {
    const [updated] = await db
      .update(orders)
      .set({ status })
      .where(eq(orders.id, id))
      .returning({ id: orders.id });

    return updated ? { ok: true } : NOT_FOUND;
  } catch (error) {
    return failed("update", error);
  }
}

// changes: { customerName, customerPhone, deliveryNote, adminNote, items }.
// items is [{ qty, priceMinor }] in the order they were saved; 0 removes one.
export async function saveOrderAction(id, changes) {
  await requireAdmin();
  if (!Number.isInteger(id)) return NOT_FOUND;

  const text = (key) => String(changes?.[key] ?? "").trim().slice(0, 2000);

  try {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    if (!order) return NOT_FOUND;

    const edits = changes?.items;
    const isValid =
      Array.isArray(edits) &&
      edits.length === order.itemsSnapshot.length &&
      edits.every(
        ({ qty, priceMinor }) =>
          Number.isInteger(qty) &&
          qty >= 0 &&
          Number.isInteger(priceMinor) &&
          priceMinor >= 0
      );
    if (!isValid) {
      return {
        ok: false,
        error: "Quantities must be whole numbers, and prices 0 or more.",
      };
    }

    const itemsSnapshot = order.itemsSnapshot
      .map((item, index) => ({
        ...item,
        qty: edits[index].qty,
        priceMinor: edits[index].priceMinor,
      }))
      .filter((item) => item.qty > 0);
    if (itemsSnapshot.length === 0 && order.itemsSnapshot.length > 0) {
      return {
        ok: false,
        error: "Keep at least one item, or cancel or delete the order instead.",
      };
    }

    const totalMinor = orderTotalMinor(itemsSnapshot);
    if (totalMinor > MAX_PG_INT) {
      return { ok: false, error: "That total is too large." };
    }

    const values = {
      customerName: text("customerName") || null,
      customerPhone: text("customerPhone") || null,
      deliveryNote: text("deliveryNote") || null,
      adminNote: text("adminNote"),
      itemsSnapshot,
      totalMinor,
    };
    await db.update(orders).set(values).where(eq(orders.id, id));
    return { ok: true, order: values };
  } catch (error) {
    return failed("save", error);
  }
}

export async function deleteOrderAction(id) {
  await requireAdmin();
  if (!Number.isInteger(id)) return NOT_FOUND;

  try {
    const [deleted] = await db
      .delete(orders)
      .where(eq(orders.id, id))
      .returning({ id: orders.id });
    return deleted ? { ok: true } : NOT_FOUND;
  } catch (error) {
    return failed("delete", error);
  }
}
