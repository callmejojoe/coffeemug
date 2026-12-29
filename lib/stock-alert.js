import { postToDiscord } from "./discord";
import { siteOrigin } from "./site";

// listings: [{ title, to }], where `to` is how many are left.
export async function sendLowStockAlert(listings) {
  const lines = listings.map(
    ({ title, to }) => `• ${title}: ${to === 0 ? "sold out" : `${to} left`}`
  );

  await postToDiscord({
    title: "Low stock",
    url: `${siteOrigin()}/admin`,
    description: lines.join("\n").slice(0, 4000),
  });
}
