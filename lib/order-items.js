// Order rules, kept apart from the database so they can be tested. Imports need
// file extensions here because `npm test` runs without a bundler.
import { MAX_PG_INT, isUnlimitedStock } from "./constants.js";

export function orderTotalMinor(items) {
  return items.reduce((sum, item) => sum + item.priceMinor * item.qty, 0);
}

// Prices the requested [{ slug, qty }] from database rows (a Map by slug), never
// from what the browser sent. Returns { items, totalMinor } or { error, status }.
export function buildOrder(requested, bySlug) {
  const items = [];

  for (const { slug, qty } of requested) {
    const product = bySlug.get(slug);
    if (!product || product.status !== "available" || product.stock <= 0) {
      const name =
        product && product.status !== "draft"
          ? product.title
          : "One of these listings";
      return { error: `${name} is no longer available.`, status: 409 };
    }
    if (!isUnlimitedStock(product.stock) && qty > product.stock) {
      return {
        error: `Only ${product.stock} of ${product.title} left in stock.`,
        status: 409,
      };
    }
    items.push({
      productId: product.id,
      slug: product.slug,
      title: product.title,
      priceMinor: product.priceMinor,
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
