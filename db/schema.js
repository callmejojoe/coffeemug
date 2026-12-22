import {
  pgTable,
  bigserial,
  text,
  integer,
  boolean,
  jsonb,
  timestamp,
} from "drizzle-orm/pg-core";

export const products = pgTable("products", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  description: text("description"),
  priceMinor: integer("price_minor").notNull(),
  currency: text("currency").notNull().default("NGN"),
  stock: integer("stock").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  images: jsonb("images").$type().notNull().default([]),
  tags: text("tags").array().notNull().default([]), // e.g. ["ceramic", "matte", "gift"]
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const orders = pgTable("orders", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  orderCode: text("order_code").notNull().unique(),
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone"),
  customerEmail: text("customer_email"),
  deliveryNote: text("delivery_note"),
  channel: text("channel").notNull(), // 'whatsapp' | 'form'
  itemsSnapshot: jsonb("items_snapshot").$type().notNull(),
  totalMinor: integer("total_minor").notNull(),
  status: text("status").notNull().default("pending_handoff"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
