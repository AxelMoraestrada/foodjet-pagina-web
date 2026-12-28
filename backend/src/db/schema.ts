import { integer, numeric, pgTable, text } from "drizzle-orm/pg-core";

export const products = pgTable("products", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: text().notNull().unique(),
  description: text().notNull(),
  price: numeric({ precision: 10, scale: 2, mode: "number" }).notNull(),
  image: text().notNull(),
  category: text().notNull(),
});
