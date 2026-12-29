// Order rules, kept apart from the database so they can be tested. Imports need
// file extensions here because `npm test` runs without a bundler.
import { MAX_CART_ITEMS, MAX_PG_INT, isUnlimitedStock } from "./constants.js";
import { findChoice, itemName, variantFields } from "./variants.js";

export function orderTotalMinor(items) {
  return items.reduce((sum, item) => sum + item.priceMinor * item.qty, 0);
}

function toItem(product, choice, { qty, priceMinor }) {
  return {
    productId: product.id,
    slug: product.slug,
    title: product.title,
    ...variantFields(choice),
    priceMinor,
    qty,
  };
}

// Prices the requested [{ slug, variantId, qty }] from database rows (a Map by slug), never
// from what the browser sent. Returns { items, totalMinor } or { error, status }.
export function buildOrder(requested, bySlug) {
  const items = [];

  for (const { slug, variantId, qty } of requested) {
    const product = bySlug.get(slug);
    const choice = findChoice(product, variantId);
    const name =
      product && product.status !== "draft"
        ? itemName({ title: product.title, ...choice })
        : "One of these listings";
    if (product?.status !== "available" || choice?.stock <= 0) {
      return { error: `${name} is no longer available.`, status: 409 };
    }
    if (!choice) {
      return {
        error: `The options for ${name} have changed. Open its page and choose one.`,
        status: 409,
      };
    }
    if (!isUnlimitedStock(choice.stock) && qty > choice.stock) {
      return {
        error: `Only ${choice.stock} of ${name} left in stock.`,
        status: 409,
      };
    }
    items.push(toItem(product, choice, { qty, priceMinor: choice.priceMinor }));
  }

  const totalMinor = orderTotalMinor(items);
  if (totalMinor > MAX_PG_INT) {
    return { error: "This order is too large to place online.", status: 400 };
  }
  return { items, totalMinor };
}

// The same for an order the admin enters by hand, from [{ productId, variantId,
// qty, priceMinor }] and a Map by id. The price is the one the admin typed, and
// drafts and sold listings are fine too. Stock is checked when it is taken.
export function buildManualOrder(requested, byId) {
  if (!Array.isArray(requested) || requested.length === 0) {
    return { error: "Add at least one item." };
  }
  if (requested.length > MAX_CART_ITEMS) {
    return { error: `An order can hold at most ${MAX_CART_ITEMS} items.` };
  }

  const items = [];
  for (const item of requested) {
    if (!item?.productId) return { error: "Choose a listing for every item." };
    const product = byId.get(item.productId);
    if (!product) {
      return { error: "One of these listings no longer exists. Choose another." };
    }

    // The listing's options may have been removed since the form was opened.
    const hasOptions = product.variants?.length > 0;
    const choice = findChoice(product, hasOptions ? item.variantId : undefined);
    if (!choice) return { error: `Choose an option for ${product.title}.` };

    const name = itemName({ title: product.title, ...choice });
    const { qty, priceMinor } = item;
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_PG_INT) {
      return { error: `The quantity of ${name} must be a whole number, 1 or more.` };
    }
    if (!Number.isInteger(priceMinor) || priceMinor < 0) {
      return { error: `The price of ${name} must be 0 or more.` };
    }
    items.push(toItem(product, choice, { qty, priceMinor }));
  }

  const totalMinor = orderTotalMinor(items);
  if (totalMinor > MAX_PG_INT) return { error: "That total is too large." };
  return { items, totalMinor };
}

const text = (value) => (typeof value === "string" ? value.trim() : "");

// Used by the order form in the browser and again on the server.
export function parseCustomer(input) {
  const customer = {
    name: text(input?.name),
    phone: text(input?.phone),
    note: text(input?.note),
  };
  const errors = {};

  if (!customer.name) errors.name = "Enter your name.";
  else if (customer.name.length > 100) errors.name = "That name is too long.";

  const digits = customer.phone.replace(/[\s()+.-]/g, "");
  if (!/^\d{7,15}$/.test(digits)) {
    errors.phone = "Enter a phone number we can reach you on.";
  }

  if (customer.note.length > 500) {
    errors.note = "Keep the delivery note under 500 characters.";
  }

  return { customer, errors, isValid: Object.keys(errors).length === 0 };
}
