import assert from "node:assert/strict";
import { test } from "node:test";
import { UNLIMITED_STOCK } from "../lib/constants.js";
import {
  markDeducted,
  newlyLow,
  shouldDeduct,
  stockChanges,
} from "../lib/stock.js";

const listings = (stocks) =>
  new Map(
    Object.entries(stocks).map(([id, stock]) => [
      Number(id),
      { id: Number(id), title: `L${id}`, stock },
    ])
  );
const items = (...pairs) => pairs.map(([productId, qty]) => ({ productId, qty }));
const levels = ({ changes }) => changes.map(({ id, to }) => [id, to]);

test("an order holds stock while it is paid or delivered", () => {
  const order = (status, stockDeducted) => ({ status, stockDeducted });
  assert.equal(shouldDeduct(order("pending", false), "paid"), true);
  assert.equal(shouldDeduct(order("cancelled", false), "delivered"), true);
  assert.equal(shouldDeduct(order("paid", true), "delivered"), true);
  assert.equal(shouldDeduct(order("paid", true), "cancelled"), false);
  assert.equal(shouldDeduct(order("delivered", true), "pending"), false);
});

test("an order paid before stock was counted isn't deducted later", () => {
  const old = { status: "paid", stockDeducted: false };
  assert.equal(shouldDeduct(old, "delivered"), false);
  assert.equal(shouldDeduct(old, "cancelled"), false);
});

test("stock is taken, adjusted, and put back", () => {
  const taken = markDeducted(items([1, 2], [2, 1]), listings({ 1: 5, 2: 1 }));
  assert.deepEqual(levels(stockChanges([], taken, listings({ 1: 5, 2: 1 }))), [[1, 3], [2, 0]]);

  const edited = [{ ...taken[0], qty: 4 }]; // two more of 1, and 2 removed
  assert.deepEqual(levels(stockChanges(taken, edited, listings({ 1: 3, 2: 0 }))), [[1, 1], [2, 1]]);
  assert.deepEqual(levels(stockChanges(edited, [], listings({ 1: 1, 2: 1 }))), [[1, 5]]);
  assert.deepEqual(levels(stockChanges(taken, taken, listings({ 1: 3, 2: 0 }))), []);
});

test("too little stock blocks everything, counting repeats together", () => {
  const stock = listings({ 1: 3, 2: 9 });
  const wanted = markDeducted(items([1, 2], [2, 1], [1, 2]), stock);
  const { changes, error } = stockChanges([], wanted, stock);
  assert.deepEqual(changes, []);
  assert.equal(error, "Not enough in stock: L1 (4 more needed, 3 left).");
});

test("unlimited and deleted listings are skipped", () => {
  const stock = listings({ 1: UNLIMITED_STOCK });
  const taken = markDeducted(items([1, 5], [404, 1], [undefined, 1]), stock);
  assert.deepEqual(stockChanges([], taken, stock), { changes: [], error: "" });
  // It was unlimited when ordered, so there is nothing to put back.
  assert.deepEqual(levels(stockChanges(taken, [], listings({ 1: 10 }))), []);
  // It was counted when ordered, and is unlimited now.
  const counted = markDeducted(items([1, 5]), listings({ 1: 10 }));
  assert.deepEqual(levels(stockChanges(counted, [], stock)), []);
});

test("only listings that just became low are reported", () => {
  const change = (from, to) => ({ from, to });
  const crossed = [change(4, 3), change(9, 0)];
  assert.deepEqual(
    newlyLow([...crossed, change(5, 4), change(3, 2), change(2, 5)]),
    crossed
  );
});
