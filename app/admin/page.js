import { Suspense } from "react";
import { requireAdmin } from "@/lib/require-admin";
import AdminDashboard from "./_components/AdminDashboard";
import AdminSkeleton from "./_components/AdminSkeleton";
import { getAdminProducts } from "./queries";

export const metadata = {
  title: "Admin Studio",
  robots: {
    index: false,
    follow: false,
  },
};

async function AdminLoader() {
  await requireAdmin();
  const products = await getAdminProducts();
  return <AdminDashboard initialProducts={products} />;
}

export default function AdminPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <AdminLoader />
    </Suspense>
  );
}
