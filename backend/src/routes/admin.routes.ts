import { asc, desc, eq } from "drizzle-orm";
import { Router } from "express";
import { db } from "../db";
import { orders, products } from "../db/schema";
import { requireAdmin, requireAuth } from "../middlewares/auth";

export const adminRoutes = Router();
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

adminRoutes.get("/orders", async (_req, res) => {
  res.json(await db.select().from(orders).orderBy(desc(orders.id)).limit(100));
});

adminRoutes.patch("/orders/:id", async (req, res) => {
  const status = req.body?.status;
  if (!statuses.includes(status)) return void res.status(400).json({ message: "Estado no válido" });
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
