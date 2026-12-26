import { MAX_CART_ITEMS, MAX_PG_INT } from "./constants.js";

// Turns an untrusted request body into [{ slug, qty }], merging repeated slugs.
export function parseCartItems(body) {
  const rawItems = Array.isArray(body) ? body : body?.items;
  if (!Array.isArray(rawItems)) {
    return { error: "Invalid cart payload" };
  }
  if (rawItems.length > MAX_CART_ITEMS) {
    return { error: `A cart can hold at most ${MAX_CART_ITEMS} listings` };
  }

  const qtyBySlug = new Map();
  for (const item of rawItems) {
    const slug = typeof item?.slug === "string" ? item.slug.trim() : "";
    if (!slug) continue;
    const qty = Math.max(1, Math.floor(Number(item.qty) || 1));
    qtyBySlug.set(
      slug,
      Math.min(MAX_PG_INT, (qtyBySlug.get(slug) || 0) + qty)
    );
  }

  return {
    items: Array.from(qtyBySlug, ([slug, qty]) => ({ slug, qty })),
  };
}
