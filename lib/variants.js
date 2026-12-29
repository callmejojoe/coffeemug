// A listing can have options, such as sizes, each with its own price and stock:
// variants: [{ id, name, priceMinor, stock }]. What a shopper buys is then one
// of those. Items in carts and orders say which with variantId and variantName.
import { UNLIMITED_STOCK, isUnlimitedStock } from "./constants.js";
import { formatMoney } from "./money.js";

// Tells two options of one listing apart. Slugs never contain "#".
export function itemKey({ slug, variantId }) {
  return variantId ? `${slug}#${variantId}` : slug;
}

export function itemName({ title, variantName }) {
  return variantName ? `${title} (${variantName})` : title;
}

// The two fields to copy from one item to another, if it has them.
export function variantFields({ variantId, variantName }) {
  return variantId ? { variantId, variantName } : {};
}

// The price and stock of the listing, or of one of its options. Null when an
// option still has to be chosen, or the chosen one no longer exists.
export function findChoice(listing, variantId) {
  if (!listing) return null;
  const { variants = [], priceMinor, stock } = listing;
  if (variants.length === 0) return variantId ? null : { priceMinor, stock };

  const variant = variants.find(({ id }) => id === variantId);
  return variant
    ? {
        variantId: variant.id,
        variantName: variant.name,
        priceMinor: variant.priceMinor,
        stock: variant.stock,
      }
    : null;
}

const inStock = (variants) => {
  const left = variants.filter(({ stock }) => stock > 0);
  return left.length > 0 ? left : variants;
};

// The listing's own columns when it has options: everything they have in stock,
// from the lowest price. The catalog can then treat every listing alike.
export function variantColumns(variants) {
  const total = variants.reduce((sum, { stock }) => sum + stock, 0);
  return {
    variants,
    priceMinor: Math.min(...inStock(variants).map((v) => v.priceMinor)),
    stock: variants.some(({ stock }) => isUnlimitedStock(stock))
      ? UNLIMITED_STOCK
      : Math.min(total, UNLIMITED_STOCK - 1),
  };
}

// "₦5,000", or "From ₦5,000" if the options have different prices.
export function priceLabel({ priceMinor, variants = [] }) {
  if (variants.length === 0) return formatMoney(priceMinor);
  const prices = inStock(variants).map((variant) => variant.priceMinor);
  const lowest = Math.min(...prices);
  return Math.max(...prices) > lowest
    ? `From ${formatMoney(lowest)}`
    : formatMoney(lowest);
}
