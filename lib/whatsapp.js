import { formatMoney } from "./money";

export function buildWhatsAppOrderUrl({
  number,
  storeName,
  orderCode,
  items,
  totalMinor,
  siteOrigin,
}) {
  const lines = [
    `Hi ${storeName}, I'd like to order:`,
    `Order code: ${orderCode}`,
    "",
  ];

  for (const item of items) {
    lines.push(
      `- ${item.title} x${item.qty} (${formatMoney(item.priceMinor * item.qty)})`,
      `  ${siteOrigin}/products/${item.slug}`
    );
  }

  lines.push("", `Total: ${formatMoney(totalMinor)}`);

  return `https://wa.me/${number}?text=${encodeURIComponent(lines.join("\n"))}`;
}
