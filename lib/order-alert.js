import { formatMoney } from "./money";

// Posts a new order to Discord. The phone number and delivery note are left out
// on purpose: they stay in the store's own database, one tap away in the link.
export async function sendOrderAlert({ orderCode, customerName, items, totalMinor, siteOrigin }) {
  const url = process.env.DISCORD_WEBHOOK_URL;
  if (!url) return;

  const lines = items.map(
    (item) => `• ${item.title} × ${item.qty} (${formatMoney(item.priceMinor * item.qty)})`
  );

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        allowed_mentions: { parse: [] }, // a name like "@everyone" pings nobody
        embeds: [
          {
            title: `New order ${orderCode}`,
            url: `${siteOrigin}/admin/orders?q=${orderCode}`,
            description: lines.join("\n").slice(0, 4000),
            color: 0xf4a282,
            fields: [
              { name: "Customer", value: customerName, inline: true },
              { name: "Total", value: formatMoney(totalMinor), inline: true },
            ],
          },
        ],
      }),
    });
    if (!response.ok) throw new Error(`Discord answered ${response.status}`);
  } catch (error) {
    console.error(`Could not send the alert for ${orderCode}`, error);
  }
}
