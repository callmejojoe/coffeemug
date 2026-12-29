import assert from "node:assert/strict";
import { test } from "node:test";
import { addCartItem, applyLiveItems, restoreItems, sanitizeCartItems } from "../lib/cart-items.js";
import { parseCartItems } from "../lib/cart-input.js";
import { UNLIMITED_STOCK } from "../lib/constants.js";
import { mergeVariants, parsePrice, parseStock, parseVariants, variantProblem } from "../lib/listing-input.js";
import { buildOrder } from "../lib/order-items.js";
import { markDeducted, stockChanges, stockColumns } from "../lib/stock.js";
import { findChoice, itemName, priceLabel, variantColumns } from "../lib/variants.js";
import { buildWhatsAppOrderUrl } from "../lib/whatsapp.js";

const small = { id: "s", name: "Small", priceMinor: 100000, stock: 5 };
const large = { id: "l", name: "Large", priceMinor: 150000, stock: 2 };
const mug = {
  id: 1, slug: "mug", title: "Mug", status: "available",
  ...variantColumns([small, large]),
};
const plain = { id: 2, slug: "cup", title: "Cup", status: "available", priceMinor: 50000, stock: 9 };
const pick = (listing, id) => ({ ...listing, ...findChoice(listing, id) });

test("a listing sums up its options", () => {
  assert.deepEqual([mug.priceMinor, mug.stock], [100000, 7]);
  assert.equal(priceLabel(mug), "From ₦1,000");
  assert.equal(priceLabel(plain), "₦500");
  // Sold-out options don't set the price, unless all of them are sold out.
  const noSmall = variantColumns([{ ...small, stock: 0 }, large]);
  assert.deepEqual([noSmall.priceMinor, priceLabel(noSmall)], [150000, "₦1,500"]);
  assert.deepEqual(variantColumns([{ ...large, stock: 0 }]).priceMinor, 150000);
  // Many counted ones never add up to "unlimited", but one unlimited is enough.
  const many = [{ ...small, stock: 150000 }, { ...large, stock: 150000 }];
  assert.ok(variantColumns(many).stock < UNLIMITED_STOCK);
  assert.equal(variantColumns([small, { ...large, stock: UNLIMITED_STOCK }]).stock, UNLIMITED_STOCK);
});

test("a choice has to match what the listing offers", () => {
  assert.equal(findChoice(mug, "l").priceMinor, 150000);
  assert.equal(findChoice(mug), null);
  assert.equal(findChoice(mug, "gone"), null);
  assert.equal(findChoice(plain).stock, 9);
  assert.equal(findChoice(plain, "s"), null);
  assert.equal(findChoice(undefined, "s"), null);
});

test("options of one listing are separate cart lines", () => {
  let { items } = addCartItem([], pick(mug, "s"), 1);
  ({ items } = addCartItem(items, pick(mug, "l"), 9));
  ({ items } = addCartItem(items, pick(mug, "s"), 1));
  assert.deepEqual(items.map((i) => [itemName(i), i.qty, i.priceMinor]), [["Mug (Small)", 2, 100000], ["Mug (Large)", 2, 150000]]);
  assert.deepEqual(sanitizeCartItems(items), items);

  const live = items.map((i) => ({ ...i, status: "available", stock: i.variantId === "s" ? 1 : 5 }));
  assert.deepEqual(applyLiveItems(items, live).map((i) => i.qty), [1, 2]);
  assert.equal(restoreItems([items[0]], items).length, 2);
});

test("cart requests keep options apart, and ignore junk", () => {
  const { items } = parseCartItems([
    { slug: "mug", variantId: "s", qty: 1 },
    { slug: "mug", variantId: "l", qty: 1 },
    { slug: "mug", variantId: "s", qty: 2 },
    { slug: "mug", variantId: { $ne: 1 }, qty: 4 },
  ]);
  assert.deepEqual(items, [
    { slug: "mug", variantId: "s", qty: 3 },
    { slug: "mug", variantId: "l", qty: 1 },
    { slug: "mug", qty: 4 },
  ]);
});

test("an order uses the option's price, stock, and name", () => {
  const bySlug = new Map([["mug", mug], ["cup", plain]]);
  const { items, totalMinor } = buildOrder(
    [{ slug: "mug", variantId: "l", qty: 2 }, { slug: "cup", qty: 1 }], bySlug);
  assert.equal(totalMinor, 350000);
  assert.deepEqual(items[0], { productId: 1, slug: "mug", title: "Mug", variantId: "l", variantName: "Large", priceMinor: 150000, qty: 2 });
  assert.equal("variantId" in items[1], false);

  const message = decodeURIComponent(buildWhatsAppOrderUrl({
    number: "1", storeName: "T", orderCode: "O", items, totalMinor, siteOrigin: "https://x.y", customer: { name: "A", phone: "1" } }));
  assert.match(message, /- Mug \(Large\) x2 \(₦3,000\)/);

  const error = (variantId, qty = 1) => buildOrder([{ slug: "mug", variantId, qty }], bySlug).error;
  assert.equal(error("l", 3), "Only 2 of Mug (Large) left in stock.");
  assert.match(error(undefined), /^The options for Mug have changed/); // an old cart
  assert.match(error("gone"), /^The options for Mug have changed/);
});

test("stock moves on the option that was sold", () => {
  const listings = new Map([[1, mug]]);
  const sold = markDeducted([
    { productId: 1, variantId: "l", qty: 2 }, { productId: 1, variantId: "s", qty: 1 }], listings);
  const { changes } = stockChanges([], sold, listings);
  assert.deepEqual(changes.map((c) => [c.title, c.from, c.to]), [["Mug (Large)", 2, 0], ["Mug (Small)", 5, 4]]);

  const after = stockColumns(mug, changes);
  assert.deepEqual([after.stock, after.variants.map((v) => v.stock)], [4, [4, 0]]);

  const back = stockChanges(sold, [], new Map([[1, { ...mug, ...after }]]));
  assert.deepEqual(stockColumns({ ...mug, ...after }, back.changes), variantColumns([small, large]));
  assert.match(stockChanges([], sold.map((i) => ({ ...i, qty: 9 })), listings).error, /Mug \(Large\) \(9 more needed, 2 left\)/);
});

test("orders from before a listing had options, or for a removed one, move nothing", () => {
  const listings = new Map([[1, mug]]);
  const held = [{ productId: 1, qty: 1, deducted: true }, { productId: 1, variantId: "gone", qty: 1, deducted: true }];
  assert.deepEqual(stockChanges(held, [], listings), { changes: [], error: "" });
  assert.deepEqual(markDeducted(held, listings).map((i) => i.deducted), [false, false]);
});

test("typed prices and stock", () => {
  assert.deepEqual(["12.5", "0", "", "-1", "abc", "1e99"].map(parsePrice), [1250, 0, null, null, null, null]);
  assert.deepEqual(["", " 3 ", "1.5", "-1", "x"].map(parseStock), [UNLIMITED_STOCK, 3, null, null, null]);
});

test("options are checked one by one", () => {
  const row = (name, price = "1", stock = "1") => ({ name, price, stock });
  const problem = (...rows) => variantProblem(rows, rows.length - 1)?.field ?? null;
  assert.equal(problem(row("S")), null);
  assert.equal(problem(row(" ")), "name");
  assert.equal(problem(row("Red"), row(" red ")), "name");
  assert.equal(problem(row("S", "")), "price");
  assert.equal(problem(row("S", "1", "1.5")), "stock");
  assert.ok(parseVariants([row("")]).error);
  assert.ok(parseVariants(Array.from({ length: 51 }, (_, i) => row(`n${i}`))).error);
  assert.deepEqual(parseVariants(undefined), { variants: [], error: "" });
});

test("saving keeps known options, and stock that wasn't touched", () => {
  const edited = parseVariants([
    { id: "l", name: "XL", price: "20", stock: "2", keepStock: true },
    { id: "s", name: "Small", price: "10", stock: "8" },
    { id: "s", name: "Copy", price: "10", stock: "1", keepStock: true },
    { id: "made-up", name: "New", price: "5", stock: "" },
  ]).variants;
  let next = 0;
  const saved = [small, { ...large, stock: 1 }]; // one Large was sold meanwhile
  assert.deepEqual(
    mergeVariants(edited, saved, () => `new${(next += 1)}`).map((v) => [v.id, v.name, v.stock]),
    [["l", "XL", 1], ["s", "Small", 8], ["new1", "Copy", 1], ["new2", "New", UNLIMITED_STOCK]]
  );
});
