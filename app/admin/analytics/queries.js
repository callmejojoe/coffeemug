import { and, eq, inArray, isNotNull, ne, notInArray, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { orders, products, productStats } from "@/db/schema";
import { MANUAL_CHANNELS, PAID_ORDER_STATUSES } from "@/lib/constants";
import { normalizeProductImages } from "@/lib/images";
import { today } from "@/lib/product-stats";
import { TIME_ZONE } from "@/lib/store-config.mjs";

const TOP_PRODUCT_LIMIT = 10;

const orderDay = sql`(${orders.createdAt} at time zone ${TIME_ZONE}::text)::date`;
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

  const viewed = db
    .select({
      id: sql`${productStats.productId}`.as("viewed_id"),
      views: sql`sum(${productStats.views})`.as("view_total"),
      cartAdds: sql`sum(${productStats.cartAdds})`.as("cart_add_total"),
      whatsappTaps: sql`sum(${productStats.whatsappTaps})`.as("tap_total"),
    })
    .from(productStats)
    .where(inRange(productStats.day))
    .groupBy(productStats.productId)
    .as("viewed");

  const sold = db
    .select({
      // Orders saved before items had an ID are matched by slug instead.
      id: sql`coalesce(
        (item->>'productId')::bigint,
        (select ${products.id} from ${products} where ${products.slug} = item->>'slug')
      )`.as("sold_id"),
      // An order can hold several options of one listing.
      orders: sql`count(distinct ${orders.id})`.as("order_total"),
      revenueMinor: sql`sum((item->>'priceMinor')::bigint * (item->>'qty')::bigint)
        filter (where ${isPaid})`.as("revenue_total"),
    })
    .from(orders)
    .crossJoin(sql`jsonb_array_elements(${orders.itemsSnapshot}) as item`)
    .where(placedInRange)
    .groupBy(sql`1`)
    .as("sold");

  const [[stats], [sales], productRows, daily] = await Promise.all([
    db.select(statTotals).from(productStats).where(inRange(productStats.day)),

    db
      .select({
        orders: total(sql`count(*)`),
        revenueMinor: total(
          sql`sum(${orders.totalMinor}) filter (where ${isPaid})`
        ),
        // Orders from before views were counted, and ones entered by hand, would
        // inflate views-to-orders.
        trackedOrders: total(
          sql`count(*) filter (where ${notInArray(orders.channel, MANUAL_CHANNELS)} and ${orderDay} >= (select min(${productStats.day}) from ${productStats}))`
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
        status: products.status,
        views: total(viewed.views),
        cartAdds: total(viewed.cartAdds),
        whatsappTaps: total(viewed.whatsappTaps),
        orders: total(sold.orders),
        revenueMinor: total(sold.revenueMinor),
      })
      .from(products)
      .leftJoin(viewed, eq(viewed.id, products.id))
      .leftJoin(sold, eq(sold.id, products.id))
      .where(or(isNotNull(viewed.id), isNotNull(sold.id)))
      .orderBy(
        sql`${viewed.views} desc nulls last`,
        sql`${viewed.whatsappTaps} desc nulls last`,
        sql`${sold.orders} desc nulls last`,
        products.id
      )
      .limit(TOP_PRODUCT_LIMIT),

    // One row per day, including the days when nothing happened. All time
    // starts on the first day with a view or an order.
    db.execute(sql`
      with viewed as (
        select ${productStats.day} as day, sum(${productStats.views}) as views
        from ${productStats}
        group by 1
      ), sold as (
        select ${orderDay} as day, count(*) as orders,
          sum(${orders.totalMinor}) filter (where ${isPaid}) as revenue
        from ${orders}
        where ${ne(orders.status, "cancelled")}
        group by 1
      )
      select to_char(d, 'YYYY-MM-DD') as day,
        coalesce(viewed.views, 0) as views,
        coalesce(sold.orders, 0) as orders,
        coalesce(sold.revenue, 0) as revenue
      from generate_series(
        (${
          days
            ? sql`${today} - ${days - 1}::int`
            : sql`coalesce(least((select min(day) from viewed), (select min(day) from sold)), ${today})`
        })::timestamp,
        (${today})::timestamp,
        interval '1 day'
      ) as d
      left join viewed on viewed.day = d::date
      left join sold on sold.day = d::date
      order by d
    `),
  ]);

  return {
    ...stats,
    ...sales,
    days: daily.map((row) => ({
      day: row.day,
      views: Number(row.views),
      orders: Number(row.orders),
      revenueMinor: Number(row.revenue),
    })),
    topProducts: productRows.map(({ images, ...product }) => ({
      ...product,
      image: normalizeProductImages(images, product.title)[0] || null,
    })),
  };
}
