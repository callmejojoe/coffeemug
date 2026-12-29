// Stock rules for orders, kept apart from the database so they can be tested.
import { LOW_STOCK, PAID_ORDER_STATUSES, isUnlimitedStock } from "./constants.js";
import { findChoice, itemName, variantColumns } from "./variants.js";

// Whether an order in `status` should hold stock. An order that was paid before
// the app counted stock is left alone, because its stock was changed by hand.
export function shouldDeduct(order, status) {
  const isPaid = PAID_ORDER_STATUSES.includes(status);
  const wasPaid = PAID_ORDER_STATUSES.includes(order.status);
  return isPaid && (order.stockDeducted || !wasPaid);
}

// Null for deleted listings and options, and for ones without a stock limit.
function countedChoice(listings, { productId, variantId }) {
  const choice = findChoice(listings.get(productId), variantId);
  return choice && !isUnlimitedStock(choice.stock) ? choice : null;
}

// Notes on each item whether stock is taken for it, so that putting it back is
// right even if its listing has switched to or from unlimited since.
export function markDeducted(items, listings) {
  return items.map((item) => ({
    ...item,
    deducted: countedChoice(listings, item) !== null,
  }));
}

// Adds up the units per listing or option, as a Map by key.
function sumUnits(items) {
  const sums = new Map();
  for (const { productId, variantId, qty, deducted } of items) {
    if (!deducted) continue;
    const key = `${productId}#${variantId || ""}`;
    const units = (sums.get(key)?.units || 0) + qty;
    sums.set(key, { productId, variantId, units });
  }
  return sums;
}

// Compares the items an order holds stock for with the ones it should hold it
// for. listings is a Map by id. Deleted and unlimited ones are skipped.
// Returns { changes: [{ id, variantId, title, from, to }], error }.
export function stockChanges(held, wanted, listings) {
  const before = sumUnits(held);
  const after = sumUnits(wanted);
  const changes = [];
  const shortages = [];

  for (const [key, item] of new Map([...before, ...after])) {
    const choice = countedChoice(listings, item);
    const needed =
      (after.get(key)?.units || 0) - (before.get(key)?.units || 0);
    if (needed === 0 || !choice) continue;

    const { stock, variantId, variantName } = choice;
    const title = itemName({
      title: listings.get(item.productId).title,
      variantName,
    });
    if (needed > stock) {
      shortages.push(`${title} (${needed} more needed, ${stock} left)`);
    }
    changes.push({
      id: item.productId,
      variantId,
      title,
      from: stock,
      to: stock - needed,
    });
  }

  return shortages.length > 0
    ? { changes: [], error: `Not enough in stock: ${shortages.join(", ")}.` }
    : { changes, error: "" };
}

// The columns to save for one listing, given the changes that are about it.
export function stockColumns({ variants = [] }, changes) {
  if (variants.length === 0) return { stock: changes[0].to };
  const newStock = new Map(changes.map(({ variantId, to }) => [variantId, to]));
  return variantColumns(
    variants.map((variant) => ({
      ...variant,
      stock: newStock.get(variant.id) ?? variant.stock,
    }))
  );
}

// The listings that have just become low, not the ones that already were.
export function newlyLow(changes) {
  return changes.filter(({ from, to }) => from > LOW_STOCK && to <= LOW_STOCK);
}
