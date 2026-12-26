import { THEME_COLOR } from "@/lib/constants";
import { getStoreSettings } from "@/lib/settings";

export default async function manifest() {
  const { storeName, bio } = await getStoreSettings();

  return {
    name: storeName,
    short_name: storeName,
    description: bio || undefined,
    start_url: "/",
    display: "standalone",
    background_color: THEME_COLOR,
    theme_color: THEME_COLOR,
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
