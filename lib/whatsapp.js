import { formatMoney } from "./money.js";
import { itemName } from "./variants.js";

function buildWhatsAppUrl(number, lines) {
  return `https://wa.me/${number}?text=${encodeURIComponent(lines.join("\n"))}`;
}

export function buildWhatsAppQuestionUrl({
  number,
  storeName,
  product,
  siteOrigin,
}) {
  return buildWhatsAppUrl(number, [
    `Hi ${storeName}, I have a question about ${product.title}:`,
    `${siteOrigin}/products/${product.slug}`,
    "",
    "",
  ]);
}

export function buildWhatsAppOrderUrl({
  number,
  storeName,
  orderCode,
  customer,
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
      `- ${itemName(item)} x${item.qty} (${formatMoney(item.priceMinor * item.qty)})`,
      `  ${siteOrigin}/products/${item.slug}`
    );
  }

  lines.push(
    "",
    `Total: ${formatMoney(totalMinor)}`,
    "",
    `Name: ${customer.name}`,
    `Phone: ${customer.phone}`
  );
  if (customer.note) lines.push(`Delivery note: ${customer.note}`);

  return buildWhatsAppUrl(number, lines);
}
