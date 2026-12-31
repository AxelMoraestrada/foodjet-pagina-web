import type { PaymentStatus } from "../payments/gateway";
import { primaryKey, unique, integer, jsonb, numeric, pgTable, text, timestamp } from "drizzle-orm/pg-core";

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
  paymentStatus: text("payment_status").$type<PaymentStatus>().default("pendiente").notNull(),
  items: jsonb().$type<{ name: string; price: number; quantity: number }[]>().notNull(),
  total: numeric({ precision: 10, scale: 2, mode: "number" }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const payments = pgTable("payments", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  orderId: integer("order_id").references(() => orders.id).notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  provider: text().notNull(),
  externalId: text("external_id"),
  checkoutUrl: text("checkout_url"),
  amountCents: integer("amount_cents").notNull(),
  currency: text().default("PEN").notNull(),
  status: text().$type<PaymentStatus>().default("pendiente").notNull(),
  idempotencyKey: text("idempotency_key").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [unique().on(t.userId, t.idempotencyKey), unique().on(t.provider, t.externalId)]);

export const webhookEvents = pgTable("webhook_events", {
  provider: text().notNull(),
  eventId: text("event_id").notNull(),
}, (t) => [primaryKey({ columns: [t.provider, t.eventId] })]);
