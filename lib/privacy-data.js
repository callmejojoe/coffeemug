// What the privacy page says. Keep it in step with what the app really does.
// uses says which optional services this copy of the store has turned on.
export function buildPrivacySections({ storeName, contactUrl, uses }) {
  return [
    {
      title: "What you give us",
      text: "When you order, we save:",
      points: [
        "your name and phone number",
        "your delivery note, if you write one",
        "what you ordered, the total, and when",
      ],
      after:
        "We use this to confirm your order, deliver it, and keep a record of the sale. You don't need an account, and we never ask for card details here.",
    },
    {
      title: "What we count",
      points: [
        "How many times each listing is viewed, added to a cart, or ordered. These are daily totals and aren't linked to you.",
        "A scrambled version of your IP address, to stop spam. It can't be turned back into your address, and old ones are cleared out.",
        uses.webAnalytics &&
          "Page visits, using Cloudflare Web Analytics, which doesn't use cookies.",
      ].filter(Boolean),
    },
    {
      title: "What stays on your device",
      text: "Your browser remembers these so you don't have to start over. Clearing this site's data in your browser removes them.",
      points: [
        "your cart",
        "the name and phone number you last ordered with",
        "your last order, shown for 7 days",
        "which listings you viewed, until you close the tab",
        uses.themeToggle && "your choice of light or dark mode",
      ].filter(Boolean),
    },
    {
      title: "Who sees it",
      text: `${storeName} does. We don't sell your details or use them for ads. These services handle some of them for us:`,
      points: [
        "WhatsApp, where your order message is sent. Its own privacy policy covers that chat.",
        "Anyone you send your receipt to, if we give you a link to one. It shows your name and what you paid for, but not your phone number or delivery note.",
        "The companies that host this site and its database.",
        uses.discord &&
          "Discord, which tells us about new orders. It gets your name, what you ordered, and the total, but not your phone number or delivery note.",
        uses.botCheck &&
          "Cloudflare Turnstile, which checks that orders come from people and not bots.",
        uses.cloudinary &&
          "Cloudinary, which serves the pictures and sees your IP address when they load.",
      ].filter(Boolean),
    },
    {
      title: "How to have it deleted",
      text: "We keep orders until we delete them. To have your details removed, or to ask what we hold, message us in the WhatsApp chat from your order and include your order code.",
      link: contactUrl
        ? { href: contactUrl, label: "Or use our contact page" }
        : null,
    },
  ];
}
