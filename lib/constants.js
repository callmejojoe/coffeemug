// Stock at or above this means "unlimited" (services). The admin form saves it
// when the stock field is left blank.
export const UNLIMITED_STOCK = 200000;

// Most distinct listings one cart or order can hold.
export const MAX_CART_ITEMS = 50;

// Largest value a Postgres integer column can store.
export const MAX_PG_INT = 2147483647;

// Drafts are private. Sold listings keep their page but leave the catalog.
export const PRODUCT_STATUSES = ["draft", "available", "sold"];

// At or below this many, the admin is warned that a listing is running out.
export const LOW_STOCK = 3;

export const ORDER_STATUSES = ["pending", "paid", "delivered", "cancelled"];

export const ORDER_STATUS_LABELS = {
  pending: "Pending",
  paid: "Paid",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

// Where an order came from.
export const ORDER_CHANNELS = {
  whatsapp: "WhatsApp",
  "walk-in": "Walk-in",
  dm: "DM",
};

// The ones the admin enters by hand. The rest are placed on the site.
export const MANUAL_CHANNELS = ["walk-in", "dm"];

// Orders in these statuses count as revenue.
export const PAID_ORDER_STATUSES = ["paid", "delivered"];

// The --bg token in globals.css, for the browser's own bars.
export const THEME_COLOR = "#EAE8E4";

// For new passwords. An existing shorter one still signs in.
export const MIN_PASSWORD_LENGTH = 8;

export const SOCIAL_PLATFORMS = [
  { id: "instagram", label: "Instagram" },
  { id: "tiktok", label: "TikTok" },
  { id: "x", label: "X (Twitter)" },
  { id: "facebook", label: "Facebook" },
];

export const MAX_SLIDES = 12;

export function isUnlimitedStock(stock) {
  return Number(stock) >= UNLIMITED_STOCK;
}
