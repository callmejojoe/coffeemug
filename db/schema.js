import {
  pgTable,
  bigint,
  bigserial,
  text,
  integer,
  boolean,
  date,
  jsonb,
  timestamp,
  uuid,
  check,
  index,
  primaryKey,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const products = pgTable("products", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  description: text("description"),
  priceMinor: integer("price_minor").notNull(),
  // Replaced by lib/store-config.mjs. Nothing reads it, but the previous version
  // of the app needs it to exist while a new one is deployed.
  currency: text("currency").notNull().default("NGN"),
  stock: integer("stock").notNull().default(0),
  status: text("status").notNull().default("available"), // see PRODUCT_STATUSES
  // Replaced by status. Still written so the previous version of the app keeps
  // working while a new one is deployed. Nothing reads it.
  isActive: boolean("is_active").notNull().default(true),
  images: text("images").array().notNull().default([]),
  // [{ id, name, priceMinor, stock }], in the order shown. With any, priceMinor
  // and stock above are worked out from them by lib/variants.js.
  variants: jsonb("variants").notNull().default([]),
  tags: text("tags").array().notNull().default([]), // e.g. ["ceramic", "matte", "gift"]
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// Old URL slugs, so links shared before a rename still reach the listing.
export const slugRedirects = pgTable("slug_redirects", {
  slug: text("slug").primaryKey(),
  productId: bigint("product_id", { mode: "number" })
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
});

export const orders = pgTable(
  "orders",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    orderCode: text("order_code").notNull().unique(),
    customerName: text("customer_name"),
    customerPhone: text("customer_phone"),
    customerEmail: text("customer_email"),
    deliveryNote: text("delivery_note"),
    adminNote: text("admin_note").notNull().default(""), // never shown to shoppers
    channel: text("channel").notNull(), // see ORDER_CHANNELS
    // [{ productId, slug, title, priceMinor, qty }], as they were when ordered,
    // with variantId and variantName if an option was chosen.
    // `deducted` is added to each one by lib/stock.js.
    itemsSnapshot: jsonb("items_snapshot").notNull(),
    totalMinor: integer("total_minor").notNull(),
    status: text("status").notNull().default("pending"), // see ORDER_STATUSES
    // Whether its items are out of the listings' stock, so none of it is taken
    // or put back twice.
    stockDeducted: boolean("stock_deducted").notNull().default(false),
    // For spotting an accidental repeat: a hash of who ordered what, or the ID
    // of the form that an order was entered in by hand.
    fingerprint: text("fingerprint"),
    // The secret part of the receipt's link. Only the admin area may read it.
    receiptToken: uuid("receipt_token").notNull().unique().defaultRandom(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("orders_created_at_idx").on(table.createdAt)]
);

// Requests per visitor, counted by lib/rate-limit.js.
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
});

// One row per listing per day, counted by lib/product-stats.js. There is no
// foreign key, so deleting a listing doesn't change past totals.
export const productStats = pgTable(
  "product_stats",
  {
    productId: bigint("product_id", { mode: "number" }).notNull(),
    day: date("day").notNull(), // in the store's time zone
    views: integer("views").notNull().default(0),
    cartAdds: integer("cart_adds").notNull().default(0),
    whatsappTaps: integer("whatsapp_taps").notNull().default(0),
  },
  (table) => [primaryKey({ columns: [table.productId, table.day] })]
);

// One row (id = 1) holding everything editable at /admin/settings.
export const settings = pgTable(
  "settings",
  {
    id: integer("id").primaryKey().default(1),
    storeName: text("store_name").notNull(),
    tagline: text("tagline").notNull().default(""),
    bio: text("bio").notNull().default(""),
    logoUrl: text("logo_url").notNull().default(""),
    faviconUrl: text("favicon_url").notNull().default(""),
    slides: jsonb("slides").notNull().default([]), // [{ url, alt, label, caption }]
    whatsappNumber: text("whatsapp_number").notNull().default(""),
    socials: jsonb("socials").notNull().default({}), // { instagram: "https://..." }
    location: text("location").notNull().default(""),
    hours: text("hours").notNull().default(""),
    deliveryInfo: text("delivery_info").notNull().default(""),
    websiteUrl: text("website_url").notNull().default(""),
    contactUrl: text("contact_url").notNull().default(""),
    heroLinkLabel: text("hero_link_label").notNull().default(""),
    heroLinkUrl: text("hero_link_url").notNull().default(""),
    theme: jsonb("theme").notNull().default({}), // see lib/theme.js
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [check("settings_single_row", sql`${table.id} = 1`)]
);
