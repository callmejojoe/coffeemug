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
  check,
  primaryKey,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const products = pgTable("products", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  description: text("description"),
  priceMinor: integer("price_minor").notNull(),
  currency: text("currency").notNull().default("NGN"),
  stock: integer("stock").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  images: text("images").array().notNull().default([]),
  tags: text("tags").array().notNull().default([]), // e.g. ["ceramic", "matte", "gift"]
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const orders = pgTable("orders", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  orderCode: text("order_code").notNull().unique(),
  customerName: text("customer_name"),
  customerPhone: text("customer_phone"),
  customerEmail: text("customer_email"),
  deliveryNote: text("delivery_note"),
  channel: text("channel").notNull(), // 'whatsapp' | 'form'
  itemsSnapshot: jsonb("items_snapshot").notNull(),
  totalMinor: integer("total_minor").notNull(),
  status: text("status").notNull().default("pending"), // see ORDER_STATUSES
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// One row per listing per day, counted by lib/product-stats.js. There is no
// foreign key, so deleting a listing doesn't change past totals.
export const productStats = pgTable(
  "product_stats",
  {
    productId: bigint("product_id", { mode: "number" }).notNull(),
    day: date("day").notNull(), // in STORE_TIME_ZONE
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
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [check("settings_single_row", sql`${table.id} = 1`)]
);
