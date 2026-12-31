import { asc, desc, eq } from "drizzle-orm";
import { Router } from "express";
import { db } from "../db";
import { orders, products, users } from "../db/schema";
import { requireAdmin, requireAuth } from "../middlewares/auth";

export const adminRoutes = Router();
const online = ["mercadopago", "stripe"];
adminRoutes.use(requireAuth, requireAdmin);

const statuses = ["recibido", "preparando", "en camino", "entregado", "cancelado"];
const validId = (v: unknown) => (Number.isInteger(Number(v)) && Number(v) > 0 && Number(v) < 1e9 ? Number(v) : 0);
const text = (v: unknown) => String(v ?? "").trim().slice(0, 500);

function readProduct(body: any) {
  const p = {
    name: text(body?.name),
    description: text(body?.description),
    category: text(body?.category),
    image: text(body?.image),
    price: Math.round(Number(body?.price) * 100) / 100,
  };
  const ok = p.name && p.description && p.category && p.image.startsWith("https://") && p.price > 0 && p.price < 10000;
  return ok ? p : null;
}

adminRoutes.get("/stats", async (_req, res) => {
  const all = await db.select().from(orders);
  const valid = all.filter((o) => o.status !== "cancelado" && (!online.includes(o.payment) || o.paymentStatus === "aprobado"));
  const sales = valid.reduce((s, o) => s + o.total, 0);
  // Fechas en hora de Lima (UTC-5)
  const day = (d: Date) => new Date(d.getTime() - 5 * 3600_000).toISOString().slice(0, 10);
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = day(new Date(Date.now() - (6 - i) * 86_400_000));
    return { date, total: valid.filter((o) => day(o.createdAt) === date).reduce((s, o) => s + o.total, 0) };
  });
  const sold = new Map<string, number>();
  valid.forEach((o) => o.items.forEach((i) => sold.set(i.name, (sold.get(i.name) ?? 0) + i.quantity)));
  const top = [...sold].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([name, quantity]) => ({ name, quantity }));
  const count = (keys: string[]) => Object.entries(keys.reduce<Record<string, number>>((a, k) => ({ ...a, [k]: (a[k] ?? 0) + 1 }), {}));
  res.json({ all: all.length, byStatus: count(all.map((o) => o.status)), payments: count(valid.map((o) => o.payment)), sales, orders: valid.length, average: valid.length ? sales / valid.length : 0, customers: new Set(valid.map((o) => o.userId)).size, week, top });
});

adminRoutes.get("/customers", async (_req, res) => {
  const list = await db.select({ id: users.id, name: users.name, email: users.email }).from(users).where(eq(users.role, "user"));
  const all = await db.select().from(orders);
  res.json(list.map((u) => {
    const own = all.filter((o) => o.userId === u.id && o.status !== "cancelado");
    return { ...u, orders: own.length, spent: own.reduce((s, o) => s + o.total, 0) };
  }));
});

adminRoutes.get("/orders", async (_req, res) => {
  res.json(await db.select().from(orders).orderBy(desc(orders.id)).limit(100));
});

adminRoutes.patch("/orders/:id", async (req, res) => {
  const status = req.body?.status;
  if (!statuses.includes(status)) return void res.status(400).json({ message: "Estado no válido" });
  const [current] = await db.select().from(orders).where(eq(orders.id, validId(req.params.id)));
  if (online.includes(current?.payment ?? "") && current?.paymentStatus !== "aprobado" && !["recibido", "cancelado"].includes(status)) {
    return void res.status(409).json({ message: "Este pedido aún no está pagado" });
  }
  const [order] = await db.update(orders).set({ status }).where(eq(orders.id, validId(req.params.id))).returning();
  if (!order) return void res.status(404).json({ message: "Pedido no encontrado" });
  res.json(order);
});

// Crea (sin id) o edita (con id) un producto
adminRoutes.put("/products{/:id}", async (req, res) => {
  const data = readProduct(req.body);
  if (!data) return void res.status(400).json({ message: "Completa todo. La imagen debe empezar con https://" });
  const id = validId(req.params.id);
  const same = await db.select().from(products).where(eq(products.name, data.name)).orderBy(asc(products.id));
  if (same.some((p) => p.id !== id)) return void res.status(409).json({ message: "Ya existe un producto con ese nombre" });
  const [product] = req.params.id
    ? await db.update(products).set(data).where(eq(products.id, id)).returning()
    : await db.insert(products).values(data).returning();
  if (!product) return void res.status(404).json({ message: "Producto no encontrado" });
  res.json(product);
});

adminRoutes.delete("/products/:id", async (req, res) => {
  await db.delete(products).where(eq(products.id, validId(req.params.id)));
  res.json({ ok: true });
});
