import { pgTable, serial, text, integer, boolean } from "drizzle-orm/pg-core";

export const items = pgTable("items", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  price: integer("price").notNull(),
  sold: boolean("sold").default(false).notNull(),
});
