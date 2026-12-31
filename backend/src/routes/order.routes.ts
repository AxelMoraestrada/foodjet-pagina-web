import { desc, eq, inArray } from "drizzle-orm";
import { Router } from "express";
import { db } from "../db";
import { orders, products } from "../db/schema";
import { requireAuth } from "../middlewares/auth";

export const orderRoutes = Router();
const payments = ["efectivo", "yape", "plin", "tarjeta", "mercadopago", "stripe"];
const text = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 200) : "");

orderRoutes.post("/", requireAuth, async (req, res) => {
  if (res.locals.user.role === "admin") {
    res.status(403).json({ message: "El administrador no puede hacer pedidos" });
    return;
  }
  const body = req.body ?? {};
  const customer = text(body.customer);
  const phone = text(body.phone);
  const address = text(body.address);
  const lines: { id: number; quantity: number }[] = Array.isArray(body.items) ? body.items.slice(0, 50) : [];
  const valid =
    customer && address && /^9\d{8}$/.test(phone) && payments.includes(body.payment) && lines.length > 0 &&
    lines.every((l) => Number.isInteger(l?.id) && l.id > 0 && l.id < 1e9 && Number.isInteger(l.quantity) && l.quantity > 0 && l.quantity <= 50);
  if (!valid) {
    res.status(400).json({ message: "Revisa los datos del pedido" });
    return;
  }

  // Los precios salen de la base de datos, nunca del navegador
  const found = await db.select().from(products).where(inArray(products.id, lines.map((l) => l.id)));
  const items = lines.flatMap((l) => {
    const p = found.find((f) => f.id === l.id);
    return p ? [{ name: p.name, price: p.price, quantity: l.quantity }] : [];
  });
  if (items.length !== lines.length) {
    res.status(400).json({ message: "Un producto ya no está disponible" });
    return;
  }
  const total = Math.round((items.reduce((s, i) => s + i.price * i.quantity, 0) + 5) * 100) / 100;

  const [order] = await db
    .insert(orders)
    .values({ userId: res.locals.user.id, customer, phone, address, reference: text(body.reference), payment: body.payment, items, total })
    .returning({ id: orders.id, total: orders.total });
  res.status(201).json(order);
});

// Cada usuario ve únicamente sus propios pedidos
orderRoutes.get("/mine", requireAuth, async (_req, res) => {
  res.json(await db.select().from(orders).where(eq(orders.userId, res.locals.user.id)).orderBy(desc(orders.id)).limit(30));
});
