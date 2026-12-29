import { ORDER_CHANNELS } from "@/lib/constants";
import { toCsv } from "@/lib/csv";
import { isAdmin } from "@/lib/require-admin";
import { CURRENCY, TIME_ZONE } from "@/lib/store-config.mjs";
import { itemName } from "@/lib/variants";
import { getAllOrders, parseOrderFilters } from "../queries";

const HEADINGS = [
  "Order code",
  "Date",
  "Status",
  "Name",
  "Phone",
  "Delivery note",
  "Items",
  `Total (${CURRENCY})`,
  "Private note",
  "Source",
];

// "2026-12-26 14:05", which spreadsheets sort and read as a date.
const dateFormat = new Intl.DateTimeFormat("sv-SE", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: TIME_ZONE,
});

// Downloads every order that matches the filters, not just one page of them.
export async function GET(request) {
  if (!(await isAdmin())) return new Response("Not signed in", { status: 401 });

  const { searchParams } = new URL(request.url);
  const rows = await getAllOrders(
    parseOrderFilters(Object.fromEntries(searchParams))
  );

  const csv = toCsv([
    HEADINGS,
    ...rows.map((order) => [
      order.orderCode,
      dateFormat.format(order.createdAt),
      order.status,
      order.customerName,
      order.customerPhone,
      order.deliveryNote,
      order.itemsSnapshot.map((item) => `${itemName(item)} x${item.qty}`).join("; "),
      order.totalMinor / 100,
      order.adminNote,
      ORDER_CHANNELS[order.channel] || order.channel,
    ]),
  ]);

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="orders-${dateFormat
        .format(new Date())
        .slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
