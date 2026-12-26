import { Suspense } from "react";
import { requireAdmin } from "@/lib/require-admin";
import AdminSkeleton from "../_components/AdminSkeleton";
import AnalyticsView from "../_components/AnalyticsView";
import { getAnalytics } from "./queries";

export const metadata = {
  title: "Analytics",
  robots: { index: false, follow: false },
};

const RANGES = [
  { id: "7", label: "7 days", days: 7 },
  { id: "30", label: "30 days", days: 30 },
  { id: "90", label: "90 days", days: 90 },
  { id: "all", label: "All time", days: null },
];
const DEFAULT_RANGE = RANGES[1];

async function AnalyticsLoader({ searchParams }) {
  await requireAdmin();
  const { range: requested } = await searchParams;
  const range = RANGES.find(({ id }) => id === requested) || DEFAULT_RANGE;

  return (
    <AnalyticsView
      analytics={await getAnalytics(range.days)}
      ranges={RANGES}
      activeRange={range.id}
    />
  );
}

export default function AdminAnalyticsPage({ searchParams }) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <AnalyticsLoader searchParams={searchParams} />
    </Suspense>
  );
}
