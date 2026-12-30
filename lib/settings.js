import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { DEFAULT_THEME, parseTheme } from "./theme";

// Used until the settings form is saved for the first time.
const DEFAULT_SETTINGS = {
  storeName: "My Store",
  tagline: "",
  bio: "",
  logoUrl: "",
  faviconUrl: "",
  slides: [],
  whatsappNumber: "",
  socials: {},
  location: "",
  hours: "",
  deliveryInfo: "",
  websiteUrl: "",
  contactUrl: "",
  heroLinkLabel: "",
  heroLinkUrl: "",
  theme: DEFAULT_THEME,
};

// Every field, including the private ones. Admin pages and server code only.
export async function getAllSettings() {
  const [row] = await db.select().from(settings).limit(1);
  if (!row) return DEFAULT_SETTINGS;
  const saved = Object.fromEntries(
    Object.keys(DEFAULT_SETTINGS).map((key) => [key, row[key]])
  );
  return { ...saved, theme: parseTheme(saved.theme) };
}

// What the storefront may see. This is sent to every visitor's browser, so the
// WhatsApp number and socials are left out until they are meant to be public.
export async function getStoreSettings() {
  "use cache";
  cacheLife("minutes");
  cacheTag("settings");

  const { whatsappNumber, socials, ...publicSettings } = await getAllSettings();
  return { ...publicSettings, acceptsWhatsapp: Boolean(whatsappNumber) };
}
