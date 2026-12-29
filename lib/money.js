import { CURRENCY, LOCALE } from "./store-config.mjs";

const money = (options) =>
  new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency: CURRENCY,
    currencyDisplay: "narrowSymbol", // "$", not "US$"
    ...options,
  });

const whole = money({ minimumFractionDigits: 0, maximumFractionDigits: 0 });
const exact = money({ minimumFractionDigits: 2, maximumFractionDigits: 2 });
const compact = money({
  notation: "compact",
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});

// "₦", or the code for a currency without a symbol of its own.
export const CURRENCY_SYMBOL = whole
  .formatToParts(0)
  .find(({ type }) => type === "currency").value;

// Prices are stored in hundredths (kobo, cents), whatever the currency.
export function formatMoney(minorUnits) {
  const minor = Number(minorUnits) || 0;
  return (minor % 100 === 0 ? whole : exact).format(minor / 100);
}

// "₦1.5k", for chart scales.
export function formatMoneyShort(minorUnits) {
  return compact.format(minorUnits / 100);
}
