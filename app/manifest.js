import { getStoreSettings } from "@/lib/settings";

export default async function manifest() {
  const { storeName, bio, theme } = await getStoreSettings();
  const { background } = theme[theme.mode];

  return {
    name: storeName,
    short_name: storeName,
    description: bio || undefined,
    start_url: "/",
    display: "standalone",
    background_color: background,
    theme_color: background,
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
