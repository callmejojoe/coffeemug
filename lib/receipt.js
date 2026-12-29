// What a receipt shows. Anyone with its link can open it, so everything on it
// is picked here, and the rest of the order never leaves the server.
import { PAID_ORDER_STATUSES } from "./constants.js";
import { itemName } from "./variants.js";

const TOKEN = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i;

// Postgres raises an error when it is asked for anything else.
export function isReceiptToken(value) {
  return TOKEN.test(value);
}

export function receiptPath(token) {
  return `/receipt/${token}`;
}

// Null for an order that isn't paid, or no longer is.
export function toReceipt(order) {
  if (!PAID_ORDER_STATUSES.includes(order?.status)) return null;
  return {
    orderCode: order.orderCode,
    customerName: order.customerName,
    createdAt: order.createdAt,
    items: order.itemsSnapshot.map((item) => ({
      name: itemName(item),
      qty: item.qty,
      priceMinor: item.priceMinor,
    })),
    totalMinor: order.totalMinor,
  };
}
