// Stock at or above this means "unlimited" (services). The admin form saves it
// when the stock field is left blank.
export const UNLIMITED_STOCK = 200000;

// Most distinct listings one cart or order can hold.
export const MAX_CART_ITEMS = 50;

// Largest value a Postgres integer column can store.
export const MAX_PG_INT = 2147483647;

export const ORDER_STATUSES = ["pending", "paid", "delivered", "cancelled"];

// Orders in these statuses count as revenue.
export const PAID_ORDER_STATUSES = ["paid", "delivered"];

// Decides when a day starts in analytics, and how order times are shown.
export const STORE_TIME_ZONE = "Africa/Lagos";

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
