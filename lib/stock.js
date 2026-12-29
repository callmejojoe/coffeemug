// Stock rules for orders, kept apart from the database so they can be tested.
import { LOW_STOCK, PAID_ORDER_STATUSES, isUnlimitedStock } from "./constants.js";

// Whether an order in `status` should hold stock. An order that was paid before
// the app counted stock is left alone, because its stock was changed by hand.
export function shouldDeduct(order, status) {
  const isPaid = PAID_ORDER_STATUSES.includes(status);
  const wasPaid = PAID_ORDER_STATUSES.includes(order.status);
  return isPaid && (order.stockDeducted || !wasPaid);
}

const isCounted = (listing) =>
  Boolean(listing) && !isUnlimitedStock(listing.stock);

// Notes on each item whether stock is taken for it, so that putting it back is
// right even if its listing has switched to or from unlimited since.
export function markDeducted(items, listings) {
  return items.map((item) => ({
    ...item,
    deducted: isCounted(listings.get(item.productId)),
  }));
}

function unitsByListing(items) {
  const units = new Map();
  for (const { productId, qty, deducted } of items) {
    if (deducted) units.set(productId, (units.get(productId) || 0) + qty);
  }
  return units;
}

// Compares the items an order holds stock for with the ones it should hold it
// for. listings is a Map by id. Deleted and unlimited listings are skipped.
// Returns { changes: [{ id, title, from, to }], error }.
export function stockChanges(held, wanted, listings) {
  const before = unitsByListing(held);
  const after = unitsByListing(wanted);
  const changes = [];
  const shortages = [];

  for (const id of new Set([...before.keys(), ...after.keys()])) {
    const listing = listings.get(id);
    const needed = (after.get(id) || 0) - (before.get(id) || 0);
    if (needed === 0 || !isCounted(listing)) continue;

    const { title, stock } = listing;
    if (needed > stock) {
      shortages.push(`${title} (${needed} more needed, ${stock} left)`);
    }
    changes.push({ id, title, from: stock, to: stock - needed });
  }

  return shortages.length > 0
    ? { changes: [], error: `Not enough in stock: ${shortages.join(", ")}.` }
    : { changes, error: "" };
}

// The listings that have just become low, not the ones that already were.
export function newlyLow(changes) {
  return changes.filter(({ from, to }) => from > LOW_STOCK && to <= LOW_STOCK);
}
