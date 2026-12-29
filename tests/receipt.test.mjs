import assert from "node:assert/strict";
import { test } from "node:test";
import { isReceiptToken, toReceipt } from "../lib/receipt.js";

const order = {
  id: 7,
  orderCode: "ORD-ABC234",
  customerName: "Ada",
  customerPhone: "08012345678",
  customerEmail: "ada@example.com",
  deliveryNote: "Blue gate",
  adminNote: "Owes me",
  channel: "dm",
  itemsSnapshot: [
    {
      productId: 1,
      slug: "tee",
      title: "Tee",
      variantId: "s",
      variantName: "Small",
      priceMinor: 500,
      qty: 2,
      deducted: true,
    },
  ],
  totalMinor: 1000,
  status: "paid",
  fingerprint: "secret",
  receiptToken: "0b3f2c1e-9d4a-4c55-8a37-2f1f6c1d9e10",
  createdAt: new Date(0),
};

test("a receipt leaves out everything that isn't meant for it", () => {
  assert.deepEqual(toReceipt(order), {
    orderCode: "ORD-ABC234",
    customerName: "Ada",
    createdAt: order.createdAt,
    items: [{ name: "Tee (Small)", qty: 2, priceMinor: 500 }],
    totalMinor: 1000,
  });
});

test("only paid orders have a receipt", () => {
  assert.ok(toReceipt({ ...order, status: "delivered" }));
  assert.equal(toReceipt({ ...order, status: "pending" }), null);
  assert.equal(toReceipt({ ...order, status: "cancelled" }), null);
  assert.equal(toReceipt(undefined), null);
});

test("only well-formed tokens are looked up", () => {
  assert.ok(isReceiptToken(order.receiptToken));
  for (const token of ["", "1", "ORD-ABC234", `${order.receiptToken}0`]) {
    assert.equal(isReceiptToken(token), false);
  }
});
