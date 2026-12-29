import { postToDiscord } from "./discord";
import { formatMoney } from "./money.js";
import { itemName } from "./variants.js";

// Posts a new order to Discord. The phone number and delivery note are left out
// on purpose: they stay in the store's own database, one tap away in the link.
export async function sendOrderAlert({ orderCode, customerName, items, totalMinor, siteOrigin }) {
  const lines = items.map(
    (item) => `• ${itemName(item)} × ${item.qty} (${formatMoney(item.priceMinor * item.qty)})`
  );

  await postToDiscord({
    title: `New order ${orderCode}`,
    url: `${siteOrigin}/admin/orders?q=${orderCode}`,
    description: lines.join("\n").slice(0, 4000),
    fields: [
      { name: "Customer", value: customerName, inline: true },
      { name: "Total", value: formatMoney(totalMinor), inline: true },
    ],
  });
}
