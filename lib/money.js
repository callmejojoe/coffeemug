export function formatMoney(minorUnits, currency = "NGN") {
  const amount = Number(minorUnits || 0) / 100;
  const hasFraction = Number(minorUnits || 0) % 100 !== 0;

  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      minimumFractionDigits: hasFraction ? 2 : 0,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(hasFraction ? 2 : 0)}`;
  }
}
