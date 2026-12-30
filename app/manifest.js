import { appIconUrl } from "@/lib/images";
import { getStoreSettings } from "@/lib/settings";

// The icons for the installed app: the owner's favicon, or the default mug.
function appIcons(faviconUrl, background) {
  // A favicon hosted elsewhere can't be resized, so it is used as it is.
  if (faviconUrl && !appIconUrl(faviconUrl, 512)) {
    return [{ src: faviconUrl, sizes: "any" }];
  }

  const png = { type: "image/png" };
  return [
    {
      ...png,
      src: appIconUrl(faviconUrl, 192) || "/icon-192.png",
      sizes: "192x192",
    },
    {
      ...png,
      src: appIconUrl(faviconUrl, 512) || "/icon-512.png",
      sizes: "512x512",
    },
    {
      // Android crops this one to a shape, so it needs a margin.
      ...png,
      src:
        appIconUrl(faviconUrl, 512, { background, scale: 0.8 }) ||
        "/icon-512.png",
      sizes: "512x512",
      purpose: "maskable",
    },
  ];
}

export default async function manifest() {
  const { storeName, bio, faviconUrl, theme } = await getStoreSettings();
  const { background } = theme[theme.mode];

  return {
    name: storeName,
    short_name: storeName,
    description: bio || undefined,
    start_url: "/",
    display: "standalone",
    background_color: background,
    theme_color: background,
    icons: appIcons(faviconUrl, background),
  };
}
