import { integer, jsonb, numeric, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const products = pgTable("products", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: text().notNull().unique(),
  description: text().notNull(),
  price: numeric({ precision: 10, scale: 2, mode: "number" }).notNull(),
  image: text().notNull(),
  category: text().notNull(),
});

export const orders = pgTable("orders", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  customer: text().notNull(),
  phone: text().notNull(),
  address: text().notNull(),
  reference: text().notNull(),
  payment: text().notNull(),
  items: jsonb().$type<{ name: string; price: number; quantity: number }[]>().notNull(),
  total: numeric({ precision: 10, scale: 2, mode: "number" }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
