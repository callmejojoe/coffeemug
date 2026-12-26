"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { ORDER_STATUSES } from "@/lib/constants";
import { requireAdmin } from "@/lib/require-admin";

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

    return updated ? { ok: true } : { ok: false, error: "Order not found." };
  } catch (error) {
    console.error("Could not update order status", error);
    return { ok: false, error: "Could not update the order. Try again." };
  }
}
