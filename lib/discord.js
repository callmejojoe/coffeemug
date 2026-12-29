// Posts to the store's Discord channel, if it has one. Never throws, because an
// alert must not break what it is about.
export async function postToDiscord(embed) {
  const url = process.env.DISCORD_WEBHOOK_URL;
  if (!url) return;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        allowed_mentions: { parse: [] }, // a name like "@everyone" pings nobody
        embeds: [{ color: 0xf4a282, ...embed }],
      }),
    });
    if (!response.ok) throw new Error(`Discord answered ${response.status}`);
  } catch (error) {
    console.error(`Could not send the alert "${embed.title}"`, error);
  }
}
