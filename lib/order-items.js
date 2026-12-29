// Order rules, kept apart from the database so they can be tested. Imports need
// file extensions here because `npm test` runs without a bundler.
import { MAX_PG_INT, isUnlimitedStock } from "./constants.js";
import { findChoice, itemName, variantFields } from "./variants.js";

export function orderTotalMinor(items) {
  return items.reduce((sum, item) => sum + item.priceMinor * item.qty, 0);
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
    items.push({
      productId: product.id,
      slug: product.slug,
      title: product.title,
      ...variantFields(choice),
      priceMinor: choice.priceMinor,
      qty,
    });
  }

  const totalMinor = orderTotalMinor(items);
  if (totalMinor > MAX_PG_INT) {
    return { error: "This order is too large to place online.", status: 400 };
  }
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
