import { integer, jsonb, numeric, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const products = pgTable("products", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: text().notNull().unique(),
  description: text().notNull(),
  price: numeric({ precision: 10, scale: 2, mode: "number" }).notNull(),
  image: text().notNull(),
  category: text().notNull(),
});

export const users = pgTable("users", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: text().notNull(),
  email: text().notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  termsAcceptedAt: timestamp("terms_accepted_at"),
  role: text().$type<"user" | "admin">().default("user").notNull(),
});

export const orders = pgTable("orders", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  userId: integer("user_id").references(() => users.id),
  customer: text().notNull(),
  phone: text().notNull(),
  address: text().notNull(),
  reference: text().notNull(),
  payment: text().notNull(),
  status: text().default("recibido").notNull(),
  items: jsonb().$type<{ name: string; price: number; quantity: number }[]>().notNull(),
  total: numeric({ precision: 10, scale: 2, mode: "number" }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
