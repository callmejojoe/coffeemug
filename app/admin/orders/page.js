import { Suspense } from "react";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { requireAdmin } from "@/lib/require-admin";
import AdminSkeleton from "../_components/AdminSkeleton";
import OrdersManager from "../_components/OrdersManager";

export const metadata = {
  title: "Orders",
  robots: { index: false, follow: false },
};

const ORDER_LIMIT = 300;

async function OrdersLoader() {
  await requireAdmin();
  const rows = await db
    .select()
    .from(orders)
    .orderBy(desc(orders.createdAt), desc(orders.id))
    .limit(ORDER_LIMIT);

  return (
    <OrdersManager
      initialOrders={rows.map((row) => ({
        ...row,
        createdAt: row.createdAt.toISOString(),
      }))}
      limit={ORDER_LIMIT}
    />
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <OrdersLoader />
    </Suspense>
  );
}
