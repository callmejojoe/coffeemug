import { and, asc, count, desc, eq, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { orders, products } from "@/db/schema";
import { ORDER_STATUSES } from "@/lib/constants";

const PAGE_SIZE = 50;

// Reads { q, status } from a URL's search params.
export function parseOrderFilters(params) {
  return {
    q: typeof params.q === "string" ? params.q.trim().slice(0, 100) : "",
    status: ORDER_STATUSES.includes(params.status) ? params.status : "all",
  };
}

// Finds an order by its code, or by the customer's name or phone.
function matchesSearch(q) {
  if (!q) return undefined;
  const pattern = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  return or(
    ilike(orders.orderCode, pattern),
    ilike(orders.customerName, pattern),
    ilike(orders.customerPhone, pattern)
  );
}

function matchesFilters({ q, status }) {
  return and(
    matchesSearch(q),
    status === "all" ? undefined : eq(orders.status, status)
  );
}

const newestFirst = [desc(orders.createdAt), desc(orders.id)];

export function getAllOrders(filters) {
  return db
    .select()
    .from(orders)
    .where(matchesFilters(filters))
    .orderBy(...newestFirst);
}

// Every listing that can go on an order entered by hand, which is all of them.
export function getOrderListings() {
  return db
    .select({
      id: products.id,
      title: products.title,
      status: products.status,
      priceMinor: products.priceMinor,
      stock: products.stock,
      variants: products.variants,
    })
    .from(products)
    .orderBy(asc(products.title), asc(products.id));
}

export async function getOrdersPage(filters, requestedPage) {
  // Counted for every status, so the tabs show what a search found in each.
  const rows = await db
    .select({ status: orders.status, count: count() })
    .from(orders)
    .where(matchesSearch(filters.q))
    .groupBy(orders.status);
  const counts = Object.fromEntries(rows.map((row) => [row.status, row.count]));
  counts.all = rows.reduce((sum, row) => sum + row.count, 0);

  const pageCount = Math.max(
    1,
    Math.ceil((counts[filters.status] || 0) / PAGE_SIZE)
  );
  const page = Math.min(pageCount, Math.max(1, Number(requestedPage) || 1));

  const pageRows = await db
    .select()
    .from(orders)
    .where(matchesFilters(filters))
    .orderBy(...newestFirst)
    .limit(PAGE_SIZE)
    .offset((Math.floor(page) - 1) * PAGE_SIZE);

  return {
    orders: pageRows.map(({ fingerprint, ...row }) => ({
      ...row,
      createdAt: row.createdAt.toISOString(),
    })),
    counts,
    page: Math.floor(page),
    pageCount,
  };
}
