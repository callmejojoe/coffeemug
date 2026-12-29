import { MAX_CART_ITEMS, MAX_PG_INT } from "./constants.js";
import { itemKey } from "./variants.js";

// Turns an untrusted request body into [{ slug, variantId, qty }], without
// variantId if no option was chosen. Repeats are merged.
export function parseCartItems(body) {
  const rawItems = Array.isArray(body) ? body : body?.items;
  if (!Array.isArray(rawItems)) {
    return { error: "Invalid cart payload" };
  }
  if (rawItems.length > MAX_CART_ITEMS) {
    return { error: `A cart can hold at most ${MAX_CART_ITEMS} listings` };
  }

  const byKey = new Map();
  for (const item of rawItems) {
    const slug = typeof item?.slug === "string" ? item.slug.trim() : "";
    if (!slug) continue;
    const variantId = typeof item.variantId === "string" && item.variantId;
    const entry = variantId ? { slug, variantId } : { slug };
    const key = itemKey(entry);
    const qty = Math.max(1, Math.floor(Number(item.qty) || 1));
    byKey.set(key, {
      ...entry,
      qty: Math.min(MAX_PG_INT, (byKey.get(key)?.qty || 0) + qty),
    });
  }

  return { items: [...byKey.values()] };
}
