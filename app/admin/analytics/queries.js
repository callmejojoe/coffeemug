import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { orders, products, productStats } from "@/db/schema";
import { PAID_ORDER_STATUSES, STORE_TIME_ZONE } from "@/lib/constants";
import { normalizeProductImages } from "@/lib/images";
import { today } from "@/lib/product-stats";

const TOP_PRODUCT_LIMIT = 10;

const orderDay = sql`(${orders.createdAt} at time zone ${STORE_TIME_ZONE}::text)::date`;
const isPaid = inArray(orders.status, PAID_ORDER_STATUSES);

// Postgres returns sums and counts as strings, and null for a sum of no rows.
function total(expression) {
  return sql`coalesce(${expression}, 0)`.mapWith(Number);
}

const statTotals = {
  views: total(sql`sum(${productStats.views})`),
  cartAdds: total(sql`sum(${productStats.cartAdds})`),
  whatsappTaps: total(sql`sum(${productStats.whatsappTaps})`),
};

// Covers the last `days` days including today, or everything when days is null.
export async function getAnalytics(days) {
  const inRange = (day) =>
    days ? sql`${day} > ${today} - ${days}::int` : undefined;
  const placedInRange = and(ne(orders.status, "cancelled"), inRange(orderDay));

  const [[stats], [sales], productRows, soldRows] = await Promise.all([
    db
      .select(statTotals)
      .from(productStats)
      .where(inRange(productStats.day)),

    db
      .select({
        orders: total(sql`count(*)`),
        revenueMinor: total(
          sql`sum(${orders.totalMinor}) filter (where ${isPaid})`
        ),
        // Orders from before views were counted would inflate views-to-orders.
        trackedOrders: total(
          sql`count(*) filter (where ${orderDay} >= (select min(${productStats.day}) from ${productStats}))`
        ),
      })
      .from(orders)
      .where(placedInRange),

    db
      .select({
        id: products.id,
        slug: products.slug,
        title: products.title,
        images: products.images,
        isActive: products.isActive,
        ...statTotals,
      })
      .from(products)
      .innerJoin(productStats, eq(productStats.productId, products.id))
      .where(inRange(productStats.day))
      .groupBy(products.id)
      .orderBy(
        sql`sum(${productStats.views}) desc`,
        sql`sum(${productStats.whatsappTaps}) desc`,
        products.id
      )
      .limit(TOP_PRODUCT_LIMIT),

    db
      .select({
        slug: sql`item->>'slug'`,
        orders: total(sql`count(*)`),
        revenueMinor: total(
          sql`sum((item->>'priceMinor')::bigint * (item->>'qty')::bigint) filter (where ${isPaid})`
        ),
      })
      .from(orders)
      .crossJoin(sql`jsonb_array_elements(${orders.itemsSnapshot}) as item`)
      .where(placedInRange)
      .groupBy(sql`item->>'slug'`),
  ]);

  const soldBySlug = new Map(soldRows.map((row) => [row.slug, row]));

  return {
    ...stats,
    ...sales,
    topProducts: productRows.map(({ images, ...product }) => ({
      ...product,
      image: normalizeProductImages(images, product.title)[0] || null,
      orders: soldBySlug.get(product.slug)?.orders || 0,
      revenueMinor: soldBySlug.get(product.slug)?.revenueMinor || 0,
    })),
  };
}
