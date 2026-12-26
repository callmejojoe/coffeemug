import { Suspense } from "react";
import { requireAdmin } from "@/lib/require-admin";
import { getAllSettings } from "@/lib/settings";
import AdminSkeleton from "../_components/AdminSkeleton";
import SettingsForm from "../_components/SettingsForm";

export const metadata = {
  title: "Store Settings",
  robots: { index: false, follow: false },
};

async function SettingsLoader() {
  await requireAdmin();
  return <SettingsForm initialSettings={await getAllSettings()} />;
}

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <SettingsLoader />
    </Suspense>
  );
}
