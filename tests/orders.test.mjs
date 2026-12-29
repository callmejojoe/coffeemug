import assert from "node:assert/strict";
import { test } from "node:test";
import { parseCartItems } from "../lib/cart-input.js";
import { MAX_CART_ITEMS, UNLIMITED_STOCK } from "../lib/constants.js";
import { toCsv } from "../lib/csv.js";
import {
  buildManualOrder,
  buildOrder,
  orderTotalMinor,
  parseCustomer,
} from "../lib/order-items.js";

const product = (slug, extra) => ({
  id: 1,
  slug,
  title: slug,
  priceMinor: 150000,
  stock: 5,
  status: "available",
  ...extra,
});
const catalog = (...products) => new Map(products.map((p) => [p.slug, p]));

test("the total comes from database prices", () => {
  const { items, totalMinor } = buildOrder(
    [
      { slug: "mug", qty: 2, priceMinor: 1 },
      { slug: "web", qty: 300 },
    ],
    catalog(
      product("mug"),
      product("web", { id: 2, priceMinor: 50, stock: UNLIMITED_STOCK })
    )
  );
  assert.equal(totalMinor, 2 * 150000 + 300 * 50);
  assert.equal(orderTotalMinor(items), totalMinor);
  assert.deepEqual(
    items.map((item) => item.productId),
    [1, 2]
  );
});

test("a renamed listing is saved under its current address", () => {
  const { items } = buildOrder(
    [{ slug: "old", qty: 1 }],
    new Map([["old", product("new")]])
  );
  assert.equal(items[0].slug, "new");
});

test("unavailable listings and too many of one are refused", () => {
  const order = (qty, extra) =>
    buildOrder([{ slug: "mug", qty }], catalog(product("mug", extra)));

  assert.equal(order(6).error, "Only 5 of mug left in stock.");
  assert.equal(order(1, { stock: 0 }).status, 409);
  assert.match(order(1, { status: "sold" }).error, /^mug is no longer/);
  assert.doesNotMatch(order(1, { status: "draft" }).error, /mug/); // private
  assert.equal(buildOrder([{ slug: "gone", qty: 1 }], new Map()).status, 409);
});

test("a total too large for the database is refused", () => {
  const huge = product("web", { priceMinor: 2e9, stock: UNLIMITED_STOCK });
  assert.equal(
    buildOrder([{ slug: "web", qty: 2 }], catalog(huge)).status,
    400
  );
});

test("cart requests are cleaned and repeats merged", () => {
  const { items } = parseCartItems({
    items: [
      { slug: "mug", qty: 1 },
      { slug: " mug ", qty: 2 },
      { slug: 5 },
      { slug: "web", qty: -1 },
    ],
  });
  assert.deepEqual(items, [
    { slug: "mug", qty: 3 },
    { slug: "web", qty: 1 },
  ]);
  assert.ok(parseCartItems(null).error);
  assert.ok(
    parseCartItems(Array(MAX_CART_ITEMS + 1).fill({ slug: "a" })).error
  );
});

test("customer details", () => {
  const ok = parseCustomer({ name: " Ada ", phone: "+234 801 234 5678" });
  assert.deepEqual(
    [ok.isValid, ok.customer.name, ok.customer.note],
    [true, "Ada", ""]
  );

  const { errors } = parseCustomer({
    name: "",
    phone: "call me",
    note: "x".repeat(501),
  });
  assert.deepEqual(Object.keys(errors), ["name", "phone", "note"]);
  assert.equal(parseCustomer(null).isValid, false);
});

test("a customer can't put a formula in the CSV", () => {
  const csv = toCsv([["=1+1", 'say "hi"', -5]]);
  assert.equal(csv, '\uFEFF"\'=1+1","say ""hi""","-5"');
});

const byId = (...products) => new Map(products.map((p) => [p.id, p]));

test("an order by hand keeps the price the admin typed", () => {
  const listings = byId(
    product("mug", { status: "sold", stock: 0 }),
    product("tee", {
      id: 2,
      variants: [{ id: "s", name: "Small", priceMinor: 700, stock: 1 }],
    })
  );
  const { items, totalMinor } = buildManualOrder(
    [
      { productId: 1, qty: 2, priceMinor: 100000 },
      { productId: 2, variantId: "s", qty: 1, priceMinor: 0 },
    ],
    listings
  );
  assert.equal(totalMinor, 200000);
  assert.deepEqual(items[1], {
    productId: 2,
    slug: "tee",
    title: "tee",
    variantId: "s",
    variantName: "Small",
    priceMinor: 0,
    qty: 1,
  });
});

test("an order by hand still has to make sense", () => {
  const listings = byId(
    product("mug"),
    product("tee", {
      id: 2,
      variants: [{ id: "s", name: "Small", priceMinor: 700, stock: 1 }],
    })
  );
  const errorFor = (changes) =>
    buildManualOrder(
      [{ productId: 1, qty: 1, priceMinor: 100, ...changes }],
      listings
    ).error;

  assert.equal(errorFor({}), undefined);
  assert.match(errorFor({ productId: 0 }), /^Choose a listing/);
  assert.match(errorFor({ productId: 9 }), /no longer exists/);
  assert.match(errorFor({ productId: 2 }), /^Choose an option for tee/);
  // The option was removed from the listing while the form was open.
  assert.equal(errorFor({ variantId: "gone" }), undefined);
  for (const qty of [0, -1, 1.5, NaN, "2", undefined]) {
    assert.match(errorFor({ qty }), /quantity of mug/);
  }
  for (const priceMinor of [-1, NaN, 0.5, undefined]) {
    assert.match(errorFor({ priceMinor }), /price of mug/);
  }
  assert.match(errorFor({ qty: 2147483647 }), /too large/);

  assert.match(buildManualOrder([], listings).error, /at least one/);
  assert.match(buildManualOrder(undefined, listings).error, /at least one/);
  assert.match(buildManualOrder([null], listings).error, /^Choose a listing/);
  assert.match(
    buildManualOrder(Array(MAX_CART_ITEMS + 1).fill({}), listings).error,
    /at most/
  );
});
