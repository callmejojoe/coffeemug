import { inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { products, productStats } from "@/db/schema";
import { STORE_TIME_ZONE } from "./constants";

export const STAT_COLUMNS = {
  view: productStats.views,
  cartAdd: productStats.cartAdds,
  whatsappTap: productStats.whatsappTaps,
};

export const today = sql`(now() at time zone ${STORE_TIME_ZONE}::text)::date`;

// Adds one to today's count for each listing. Unknown slugs are ignored.
export async function countProductEvent(type, slugs) {
  const column = sql.identifier(STAT_COLUMNS[type].name);

  // Sorted by id so that overlapping carts can't deadlock each other.
  await db.execute(sql`
    insert into ${productStats} (product_id, day, ${column})
    select ${products.id}, ${today}, 1
    from ${products}
    where ${inArray(products.slug, slugs)}
    order by ${products.id}
    on conflict (product_id, day)
    do update set ${column} = ${productStats}.${column} + 1
  `);
}
