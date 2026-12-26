const naira = (fractionDigits) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: 2,
  });

const wholeNaira = naira(0);
const nairaAndKobo = naira(2);

// Prices are stored in kobo.
export function formatMoney(minorUnits) {
  const minor = Number(minorUnits) || 0;
  return (minor % 100 === 0 ? wholeNaira : nairaAndKobo).format(minor / 100);
}
