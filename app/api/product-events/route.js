import { MAX_CART_ITEMS } from "@/lib/constants";
import { STAT_COLUMNS, countProductEvent } from "@/lib/product-stats";
import { isAdmin } from "@/lib/require-admin";

export async function POST(request) {
  const body = await request.json().catch(() => null);
  const slugs = body?.slugs;
  if (
    !Object.hasOwn(STAT_COLUMNS, body?.type) ||
    !Array.isArray(slugs) ||
    slugs.length === 0 ||
    slugs.length > MAX_CART_ITEMS ||
    !slugs.every((slug) => typeof slug === "string")
  ) {
    return new Response(null, { status: 400 });
  }

  try {
    // The owner checking their own store shouldn't look like customer interest.
    if (!(await isAdmin())) await countProductEvent(body.type, slugs);
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("Could not count product event", error);
    return new Response(null, { status: 500 });
  }
}
