import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addCartItem,
  applyLiveItems,
  cartTotalMinor,
  restoreItems,
  sanitizeCartItems,
} from "../lib/cart-items.js";
import { MAX_CART_ITEMS, UNLIMITED_STOCK } from "../lib/constants.js";

const mug = { slug: "mug", title: "Mug", priceMinor: 150000, stock: 5 };
const inCart = (qty, extra) => ({ ...mug, image: "", qty, ...extra });
const live = (extra) => ({ ...mug, image: "", status: "available", ...extra });

test("adding stops at the stock and says why", () => {
  assert.equal(addCartItem([], mug, 2).items[0].qty, 2);

  const partly = addCartItem([inCart(4)], mug, 3);
  assert.equal(partly.items[0].qty, 5);
  assert.deepEqual([partly.added, partly.reason], [1, "stock"]);

  const items = [inCart(5)];
  assert.equal(addCartItem(items, mug).items, items);
});

test("services have no stock limit", () => {
  const service = { ...mug, stock: UNLIMITED_STOCK };
  assert.equal(addCartItem([], service, 999).added, 999);
});

test("a full cart takes more of what it has, but nothing new", () => {
  const full = Array.from({ length: MAX_CART_ITEMS }, (_, i) =>
    inCart(1, { slug: `item-${i}` })
  );
  assert.equal(addCartItem(full, mug).reason, "full");
  assert.equal(addCartItem(full, { ...mug, slug: "item-0" }).added, 1);
});

test("a stock check never undoes a newer quantity", () => {
  // The check was sent with 1 in the cart, then the shopper pressed + twice.
  const [item] = applyLiveItems([inCart(3)], [live({ qty: 1 })]);
  assert.equal(item.qty, 3);
});

test("a stock check lowers a quantity that is too high", () => {
  assert.equal(applyLiveItems([inCart(5)], [live({ stock: 2 })])[0].qty, 2);
});

test("a stock check ignores items removed since, and keeps unknown ones", () => {
  assert.deepEqual(applyLiveItems([], [live()]), []);
  const items = [inCart(2)];
  assert.deepEqual(
    applyLiveItems(items, [{ slug: "mug", status: "deleted" }]),
    items
  );
});

test("the price the shopper last saw is kept until it matches again", () => {
  const [raised] = applyLiveItems([inCart(1)], [live({ priceMinor: 160000 })]);
  assert.deepEqual(
    [raised.priceMinor, raised.previousPriceMinor],
    [160000, 150000]
  );

  const [again] = applyLiveItems([raised], [live({ priceMinor: 170000 })]);
  assert.equal(again.previousPriceMinor, 150000);

  const [back] = applyLiveItems([again], [live()]);
  assert.equal("previousPriceMinor" in back, false);
});

test("restoring an order leaves what is already in the cart alone", () => {
  const items = restoreItems(
    [inCart(1)],
    [inCart(4), inCart(2, { slug: "bowl" })]
  );
  assert.deepEqual(
    items.map(({ slug, qty }) => [slug, qty]),
    [
      ["mug", 1],
      ["bowl", 2],
    ]
  );
});

test("damaged saved carts are cleaned up", () => {
  assert.deepEqual(sanitizeCartItems("nonsense"), []);
  const [item, ...rest] = sanitizeCartItems([
    null,
    {},
    { slug: " mug ", qty: "-3" },
  ]);
  assert.deepEqual(
    [item.slug, item.qty, item.priceMinor, rest.length],
    ["mug", 1, 0, 0]
  );
});

test("cart total", () => {
  assert.equal(
    cartTotalMinor([inCart(2), inCart(1, { priceMinor: 50 })]),
    300050
  );
  assert.equal(cartTotalMinor([]), 0);
});
