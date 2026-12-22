import { formatMoney } from "./money";

export function buildWhatsAppOrderUrl(items) {
  const rawNumber = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "").replace(
    /\D/g,
    ""
  );

  const lines = ["Hi CoffeeMug, I'd like to order:"];
  let totalMinor = 0;
  let currency = "NGN";

  for (const item of items) {
    const qty = item.qty || 1;
    const lineMinor = (item.priceMinor || 0) * qty;
    totalMinor += lineMinor;
    currency = item.currency || currency;
    lines.push(
      `- ${item.title} x${qty} (${formatMoney(lineMinor, currency)})`
    );
  }

  if (items.length > 1) {
    lines.push(`Total: ${formatMoney(totalMinor, currency)}`);
  }

  const text = encodeURIComponent(lines.join("\n"));
  return rawNumber
    ? `https://wa.me/${rawNumber}?text=${text}`
    : `https://wa.me/?text=${text}`;
}
