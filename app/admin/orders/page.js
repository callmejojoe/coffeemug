import { Suspense } from "react";
import { requireAdmin } from "@/lib/require-admin";
import AdminSkeleton from "../_components/AdminSkeleton";
import OrdersManager from "../_components/OrdersManager";
import { getOrdersPage, parseOrderFilters } from "./queries";

export const metadata = {
  title: "Orders",
  robots: { index: false, follow: false },
};

async function OrdersLoader({ searchParams }) {
  await requireAdmin();
  const params = await searchParams;
  const filters = parseOrderFilters(params);
  const { orders, ...result } = await getOrdersPage(filters, params.page);

  return <OrdersManager initialOrders={orders} {...filters} {...result} />;
}

export default function AdminOrdersPage({ searchParams }) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <OrdersLoader searchParams={searchParams} />
    </Suspense>
  );
}
