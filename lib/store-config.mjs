// The store's currency and time zone, from STORE_CURRENCY and STORE_TIME_ZONE.
// next.config.mjs checks both and builds them into the browser's code too.
export const CURRENCY =
  (process.env.STORE_CURRENCY || "").trim().toUpperCase() || "NGN";

// Decides when a day starts in analytics, and how order times are shown.
export const TIME_ZONE =
  (process.env.STORE_TIME_ZONE || "").trim() || "Africa/Lagos";

// How numbers and dates are written. The site's text is English only.
export const LOCALE = "en-GB";

// Returns what is wrong with the settings, or "".
export function storeConfigProblem(currency = CURRENCY, timeZone = TIME_ZONE) {
  if (!Intl.supportedValuesOf("currency").includes(currency)) {
    return `STORE_CURRENCY is "${currency}", which isn't a currency code. Use one like NGN or USD.`;
  }
  try {
    // Postgres reads offsets like "+01:00" the other way round, so names only.
    if (!/^[a-z]/i.test(timeZone)) throw new RangeError();
    new Intl.DateTimeFormat(LOCALE, { timeZone });
  } catch {
    return `STORE_TIME_ZONE is "${timeZone}", which isn't a time zone name. Use one like Africa/Lagos.`;
  }
  return "";
}
