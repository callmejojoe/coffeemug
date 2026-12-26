import assert from "node:assert/strict";
import { test } from "node:test";
import { parseCartItems } from "../lib/cart-input.js";
import { MAX_CART_ITEMS, UNLIMITED_STOCK } from "../lib/constants.js";
import { toCsv } from "../lib/csv.js";
import {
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
