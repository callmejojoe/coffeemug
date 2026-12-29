"use server";

import { updateTag } from "next/cache";
import { after } from "next/server";
import { asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { orders, products } from "@/db/schema";
import { MAX_PG_INT, ORDER_STATUSES } from "@/lib/constants";
import { orderTotalMinor } from "@/lib/order-items";
import { requireAdmin } from "@/lib/require-admin";
import {
  markDeducted,
  newlyLow,
  shouldDeduct,
  stockChanges,
  stockColumns,
} from "@/lib/stock";
import { sendLowStockAlert } from "@/lib/stock-alert";

const NOT_FOUND = { ok: false, error: "Order not found." };

// The order's listings as a Map by id, locked until the transaction ends.
// Always locked in the same order, so two orders can't deadlock each other.
async function lockListings(tx, items) {
  const ids = items.map((item) => item.productId).filter(Number.isInteger);
  if (ids.length === 0) return new Map();
  const rows = await tx
    .select({
      id: products.id,
      title: products.title,
      priceMinor: products.priceMinor,
      stock: products.stock,
      variants: products.variants,
    })
    .from(products)
    .where(inArray(products.id, ids))
    .orderBy(asc(products.id))
    .for("update");
  return new Map(rows.map((row) => [row.id, row]));
}

// Changes or deletes an order and moves its stock to match, all or nothing.
// decide(order) returns { error }, or { values, deduct }: the columns to save
// (null deletes the order), and whether it should hold stock afterwards.
async function changeOrder(id, action, decide) {
  if (!Number.isInteger(id)) return NOT_FOUND;

  try {
    const { changes = [], ...result } = await db.transaction(async (tx) => {
      const [order] = await tx
        .select()
        .from(orders)
        .where(eq(orders.id, id))
        .for("update");
      if (!order) return NOT_FOUND;

      const { values, deduct, error } = decide(order);
      if (error) return { ok: false, error };

      let changes = [];
      if (deduct || order.stockDeducted) {
        const listings = await lockListings(tx, order.itemsSnapshot);
        let items = values?.itemsSnapshot ?? order.itemsSnapshot;
        if (!order.stockDeducted) items = markDeducted(items, listings);

        const stock = stockChanges(
          order.stockDeducted ? order.itemsSnapshot : [],
          deduct ? items : [],
          listings
        );
        if (stock.error) return { ok: false, error: stock.error };

        changes = stock.changes;
        for (const productId of new Set(changes.map((change) => change.id))) {
          const own = changes.filter((change) => change.id === productId);
          await tx
            .update(products)
            .set(stockColumns(listings.get(productId), own))
            .where(eq(products.id, productId));
        }
        if (values) {
          values.itemsSnapshot = items;
          values.stockDeducted = deduct;
        }
      }

      if (values) await tx.update(orders).set(values).where(eq(orders.id, id));
      else await tx.delete(orders).where(eq(orders.id, id));
      return { ok: true, order: values, changes };
    });

    if (changes.length > 0) {
      updateTag("products");
      const low = newlyLow(changes);
      if (low.length > 0) after(() => sendLowStockAlert(low));
    }
    return result;
  } catch (error) {
    console.error(`Could not ${action} the order`, error);
    return { ok: false, error: `Could not ${action} the order. Try again.` };
  }
}

export async function updateOrderStatusAction(id, status) {
  await requireAdmin();
  if (!ORDER_STATUSES.includes(status)) {
    return { ok: false, error: "Invalid order update." };
  }

  return changeOrder(id, "update", (order) => ({
    values: { status },
    deduct: shouldDeduct(order, status),
  }));
}

// changes: { customerName, customerPhone, deliveryNote, adminNote, items }.
// items is [{ qty, priceMinor }] in the order they were saved; 0 removes one.
export async function saveOrderAction(id, changes) {
  await requireAdmin();

  const text = (key) => String(changes?.[key] ?? "").trim().slice(0, 2000);

  return changeOrder(id, "save", (order) => {
    const edits = changes?.items;
    const isValid =
      Array.isArray(edits) &&
      edits.length === order.itemsSnapshot.length &&
      edits.every(
        (edit) =>
          Number.isInteger(edit?.qty) &&
          edit.qty >= 0 &&
          Number.isInteger(edit.priceMinor) &&
          edit.priceMinor >= 0
      );
    if (!isValid) {
      return { error: "Quantities must be whole numbers, and prices 0 or more." };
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
        error: "Keep at least one item, or cancel or delete the order instead.",
      };
    }

    const totalMinor = orderTotalMinor(itemsSnapshot);
    if (totalMinor > MAX_PG_INT) return { error: "That total is too large." };

    const customerName = text("customerName") || null;
    const customerPhone = text("customerPhone") || null;

    return {
      values: {
        customerName,
        customerPhone,
        // It is made from the customer's details, so it goes when they do.
        ...(customerName || customerPhone ? {} : { fingerprint: null }),
        deliveryNote: text("deliveryNote") || null,
        adminNote: text("adminNote"),
        itemsSnapshot,
        totalMinor,
      },
      deduct: order.stockDeducted,
    };
  });
}

export async function deleteOrderAction(id) {
  await requireAdmin();
  return changeOrder(id, "delete", () => ({ values: null, deduct: false }));
}
