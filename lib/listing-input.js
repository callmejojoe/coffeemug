// Reads what was typed in the listing editor. Used there and on the server.
import { MAX_PG_INT, UNLIMITED_STOCK } from "./constants.js";

export const MAX_VARIANTS = 50;
const MAX_NAME_LENGTH = 60;

export const PRICE_ERROR = "Enter a valid price (0 or greater).";
export const STOCK_ERROR =
  "Stock must be a whole number (0 or greater), or blank for services.";

// Both return null if the text isn't valid.
export function parsePrice(value) {
  const text = String(value ?? "").trim();
  const minor = Math.round(Number(text) * 100);
  return text && minor >= 0 && minor <= MAX_PG_INT ? minor : null;
}

export function parseStock(value) {
  const text = String(value ?? "").trim();
  if (!text) return UNLIMITED_STOCK;
  const stock = Number(text);
  return Number.isInteger(stock) && stock >= 0 && stock <= MAX_PG_INT
    ? stock
    : null;
}

const nameOf = (row) => String(row?.name ?? "").trim();

// What is wrong with one option, as { field, message }, or null.
export function variantProblem(rows, index) {
  const row = rows[index];
  const name = nameOf(row);
  if (!name) return { field: "name", message: "Give this option a name." };
  if (name.length > MAX_NAME_LENGTH) {
    return {
      field: "name",
      message: `Keep the name under ${MAX_NAME_LENGTH} characters.`,
    };
  }
  const isRepeat = rows
    .slice(0, index)
    .some((other) => nameOf(other).toLowerCase() === name.toLowerCase());
  if (isRepeat) {
    return { field: "name", message: "Another option has this name." };
  }
  if (parsePrice(row.price) === null) {
    return { field: "price", message: PRICE_ERROR };
  }
  if (parseStock(row.stock) === null) {
    return { field: "stock", message: STOCK_ERROR };
  }
  return null;
}

// rows: [{ id, name, price, stock, keepStock }]. Returns { variants, error }.
export function parseVariants(rows) {
  const list = Array.isArray(rows) ? rows : [];
  if (list.length > MAX_VARIANTS) {
    return {
      variants: [],
      error: `A listing can have at most ${MAX_VARIANTS} options.`,
    };
  }
  if (list.some((_, index) => variantProblem(list, index))) {
    return { variants: [], error: "Check the highlighted options." };
  }
  return {
    variants: list.map((row) => ({
      id: row.id,
      name: nameOf(row),
      priceMinor: parsePrice(row.price),
      stock: parseStock(row.stock),
      keepStock: Boolean(row.keepStock),
    })),
    error: "",
  };
}

// Options that already exist keep their ID, which carts and orders refer to.
// One whose stock wasn't touched keeps the saved number, because an order may
// have changed it while the editor was open.
export function mergeVariants(edited, saved, createId) {
  const unclaimed = new Map(saved.map((variant) => [variant.id, variant]));
  return edited.map(({ id, keepStock, ...variant }) => {
    const existing = unclaimed.get(id);
    unclaimed.delete(id);
    if (!existing) return { id: createId(), ...variant };
    return {
      id,
      ...variant,
      stock: keepStock ? existing.stock : variant.stock,
    };
  });
}
