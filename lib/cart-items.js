// The cart's rules, kept apart from storage and React so they can be tested.
// Imports need file extensions here because `npm test` runs without a bundler.
import { MAX_CART_ITEMS, isUnlimitedStock } from "./constants.js";
import { itemKey, variantFields } from "./variants.js";

export function stockLimit(stock) {
  return isUnlimitedStock(stock) ? Infinity : Math.max(0, Number(stock) || 0);
}

export function sanitizeCartItems(rawItems) {
  if (!Array.isArray(rawItems)) return [];
  return rawItems
    .filter((item) => item && typeof item.slug === "string" && item.slug.trim())
    .slice(0, MAX_CART_ITEMS)
    .map((item) => ({
      slug: item.slug.trim(),
      title: typeof item.title === "string" && item.title ? item.title : item.slug,
      ...(typeof item.variantId === "string" ? variantFields(item) : {}),
      priceMinor: Math.max(0, Number(item.priceMinor) || 0),
      image: typeof item.image === "string" ? item.image : "",
      stock: Number.isFinite(Number(item.stock)) ? Number(item.stock) : 1,
      qty: Math.max(1, Math.floor(Number(item.qty) || 1)),
      // Set when the price changed after the shopper last saw it.
      ...(Number.isFinite(item.previousPriceMinor)
        ? { previousPriceMinor: item.previousPriceMinor }
        : {}),
    }));
}

// Returns { items, added, reason }. added can be less than qty, and reason says
// why: "stock" (no more in stock) or "full" (too many different listings).
// For a listing with options, pass { ...listing, ...findChoice(listing, id) }.
export function addCartItem(items, product, qty = 1) {
  const wanted = Math.max(1, Math.floor(Number(qty) || 1));
  const existing = items.find(
    (item) => itemKey(item) === itemKey(product)
  );
  if (!existing && items.length >= MAX_CART_ITEMS) {
    return { items, added: 0, reason: "full" };
  }

  const inCart = existing?.qty || 0;
  const added = Math.min(
    wanted,
    Math.max(0, stockLimit(product.stock) - inCart)
  );
  const reason = added < wanted ? "stock" : null;
  if (added === 0) return { items, added, reason };

  const firstImage = product.images?.[0];
  const next = {
    slug: product.slug,
    title: product.title,
    ...variantFields(product),
    priceMinor: product.priceMinor,
    image:
      (typeof firstImage === "string" ? firstImage : firstImage?.url) ||
      existing?.image ||
      "",
    stock: product.stock,
    qty: inCart + added,
  };

  return {
    items: existing
      ? items.map((item) => (item === existing ? next : item))
      : [...items, next],
    added,
    reason,
  };
}

// Applies a stock check to the cart as it is now, which may have changed since
// the check started. So a quantity is only ever lowered to fit the stock, never
// replaced by the one that was sent.
export function applyLiveItems(items, liveItems) {
  const liveByKey = new Map(
    (liveItems || [])
      .filter((live) => live?.status === "available")
      .map((live) => [itemKey(live), live])
  );

  return items.map((item) => {
    const live = liveByKey.get(itemKey(item));
    if (!live) return item;

    const { previousPriceMinor = item.priceMinor, ...rest } = item;
    return {
      ...rest,
      title: live.title,
      ...variantFields(live),
      priceMinor: live.priceMinor,
      image: live.image,
      stock: live.stock,
      qty: Math.max(1, Math.min(item.qty, stockLimit(live.stock))),
      ...(previousPriceMinor === live.priceMinor ? {} : { previousPriceMinor }),
    };
  });
}

// Puts the items of an earlier order back, leaving anything already there alone.
export function restoreItems(items, orderItems) {
  const inCart = new Set(items.map(itemKey));
  return sanitizeCartItems([
    ...items,
    ...orderItems.filter((item) => !inCart.has(itemKey(item))),
  ]);
}

export function cartTotalMinor(items) {
  return items.reduce(
    (sum, item) => sum + (item.priceMinor || 0) * (item.qty || 0),
    0
  );
}
