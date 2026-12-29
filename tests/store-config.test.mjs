import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { storeConfigProblem } from "../lib/store-config.mjs";
import { buildPrivacySections } from "../lib/privacy-data.js";

// The settings are read once, on import, so each case needs its own process.
function load(env) {
  const code = `
    import { CURRENCY, TIME_ZONE } from "./lib/store-config.mjs";
    import { CURRENCY_SYMBOL, formatMoney, formatMoneyShort } from "./lib/money.js";
    console.log(JSON.stringify([CURRENCY, TIME_ZONE, CURRENCY_SYMBOL,
      formatMoney(3000000), formatMoney(123450), formatMoneyShort(150000)]));`;
  return JSON.parse(
    execFileSync(process.execPath, ["--input-type=module", "-e", code], {
      cwd: new URL("..", import.meta.url),
      env: { STORE_CURRENCY: "", STORE_TIME_ZONE: "", ...env },
      stdio: ["ignore", "pipe", "ignore"],
    })
  );
}

test("the store uses naira and Lagos time unless told otherwise", () => {
  assert.deepEqual(load({}), [
    "NGN", "Africa/Lagos", "₦", "₦30,000", "₦1,234.50", "₦1.5k",
  ]);
});

test("both can be changed", () => {
  assert.deepEqual(
    load({ STORE_CURRENCY: " usd ", STORE_TIME_ZONE: "America/New_York" }),
    ["USD", "America/New_York", "$", "$30,000", "$1,234.50", "$1.5k"]
  );
});

test("bad settings are caught", () => {
  assert.equal(storeConfigProblem("GHS", "Africa/Accra"), "");
  assert.match(storeConfigProblem("NAIRA", "UTC"), /STORE_CURRENCY is "NAIRA"/);
  assert.match(storeConfigProblem("XYZ", "UTC"), /STORE_CURRENCY/);
  assert.match(storeConfigProblem("NGN", "Lagos"), /STORE_TIME_ZONE is "Lagos"/);
  assert.match(storeConfigProblem("NGN", "+01:00"), /STORE_TIME_ZONE/);
});

test("the privacy page only names services that are on", () => {
  const read = (uses, contactUrl = "") =>
    JSON.stringify(buildPrivacySections({ storeName: "T", contactUrl, uses }));
  assert.doesNotMatch(read({}), /Discord|Turnstile|Cloudinary|Web Analytics|false/);
  assert.match(read({ discord: true }), /Discord/);
  assert.match(read({}, "https://example.com"), /contact page/);
});
