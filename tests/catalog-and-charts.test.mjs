import assert from "node:assert/strict";
import { test } from "node:test";
import {
  NO_FILTERS,
  readFilters,
  writeFilters,
} from "../lib/catalog-filters.js";
import { groupDays, niceMax } from "../lib/chart-periods.js";
import { moveItem } from "../lib/move-item.js";

const SORTS = ["newest", "price-asc"];

test("filters survive a trip through the address", () => {
  const filters = { tag: "home & garden", query: "red mug", sort: "price-asc" };
  const search = writeFilters("?utm_source=ig", filters);
  assert.deepEqual(readFilters(search, SORTS), filters);
  assert.equal(writeFilters(search, NO_FILTERS), "?utm_source=ig");
  assert.equal(writeFilters("", NO_FILTERS), "");
  assert.deepEqual(readFilters("?sort=nonsense", SORTS), NO_FILTERS);
});

const days = (count) =>
  Array.from({ length: count }, (_, i) => ({
    day: new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10),
    views: 1,
    orders: 2,
    revenueMinor: 3,
  }));

test("chart periods lose nothing and end today", () => {
  for (const [count, unit, bars] of [
    [7, "day", 7],
    [30, "day", 30],
    [90, "week", 13],
    [400, "month", 14],
  ]) {
    const { unit: actual, periods } = groupDays(days(count));
    assert.deepEqual([actual, periods.length], [unit, bars]);
    assert.equal(
      periods.reduce((sum, p) => sum + p.views, 0),
      count
    );
    assert.equal(periods.at(-1).end, days(count).at(-1).day);
  }
});

test("chart scales end on a round number", () => {
  assert.deepEqual(
    [0, 1, 3, 10, 11, 4999].map(niceMax),
    [1, 1, 5, 10, 20, 5000]
  );
});

test("moving an item", () => {
  assert.deepEqual(moveItem(["a", "b", "c"], 0, 2), ["b", "c", "a"]);
  assert.deepEqual(moveItem(["a", "b", "c"], 2, 0), ["c", "a", "b"]);
  assert.deepEqual(moveItem(["a", "b"], 1, 2), ["a", "b"]);
});
