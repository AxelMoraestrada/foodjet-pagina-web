import { and, eq } from "drizzle-orm";
import { IncomingHttpHeaders } from "http";
import { db } from "../db";
import { orders, payments, webhookEvents } from "../db/schema";
import { canMove, PaymentStatus } from "./gateway";
import { getGateway } from "./registry";

export class PaymentError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

function gatewayFor(name: string) {
  const gateway = getGateway(name);
  if (!gateway) throw new PaymentError(400, "Pasarela no disponible");
  return gateway;
}

export async function startCheckout(userId: number, orderId: number, provider: string, key: string) {
  const gateway = gatewayFor(provider);
  const payment = await db.transaction(async (tx) => {
    // Bloquea el pedido: dos clics simultáneos se atienden en fila
    const [order] = await tx.select().from(orders).where(and(eq(orders.id, orderId), eq(orders.userId, userId))).for("update");
    if (!order) throw new PaymentError(404, "Pedido no encontrado");
    if (order.status === "cancelado" || order.paymentStatus === "aprobado") throw new PaymentError(409, "Este pedido no admite pagos");

    const [sameKey] = await tx.select().from(payments).where(and(eq(payments.userId, userId), eq(payments.idempotencyKey, key)));
    if (sameKey) {
      if (sameKey.orderId !== orderId || sameKey.provider !== provider) throw new PaymentError(409, "Clave de idempotencia reutilizada");
      return sameKey;
    }
    const [open] = await tx.select().from(payments).where(and(eq(payments.orderId, orderId), eq(payments.provider, provider), eq(payments.status, "pendiente")));
    if (open) return open;

    // El monto sale de la base de datos, en céntimos
    const [created] = await tx.insert(payments)
      .values({ orderId, userId, provider, idempotencyKey: key, amountCents: Math.round(order.total * 100) })
      .returning();
    return created;
  });
  if (payment.checkoutUrl) return { url: payment.checkoutUrl };

  const checkout = await gateway.createCheckout({ orderId, amountCents: payment.amountCents, currency: payment.currency, idempotencyKey: `foodjet-${payment.id}-${payment.createdAt.getTime()}` });
  await db.update(payments).set({ externalId: checkout.externalId, checkoutUrl: checkout.url }).where(eq(payments.id, payment.id));
  return { url: checkout.url };
}

export async function handleWebhook(provider: string, rawBody: Buffer, headers: IncomingHttpHeaders, query: Record<string, unknown>) {
  const gateway = gatewayFor(provider);
  let event;
  try {
    event = gateway.parseWebhook(rawBody, headers, query);
  } catch {
    throw new PaymentError(400, "Aviso no válido");
  }
  if (!event) return "ignorado";
  const real = await gateway.getPayment(event.externalId);

  // Registro del evento y cambio de estado ocurren juntos, o no ocurre nada
  return db.transaction(async (tx) => {
    const [fresh] = await tx.insert(webhookEvents).values({ provider, eventId: event.eventId }).onConflictDoNothing().returning();
    if (!fresh) return "duplicado";
    return apply(tx, provider, event.externalId, real);
  });
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Real = { status: PaymentStatus; amountCents: number; currency: string };

async function apply(tx: Tx, provider: string, externalId: string, real: Real) {
    const [payment] = await tx.select().from(payments)
      .where(and(eq(payments.provider, provider), eq(payments.externalId, externalId))).for("update");
    if (!payment) throw new PaymentError(404, "Pago no encontrado"); // la pasarela reintentará
    if (real.amountCents !== payment.amountCents || real.currency !== payment.currency) {
      console.error(`Monto distinto en el pago ${payment.id}`);
      return "monto_distinto";
    }
    if (!canMove(payment.status, real.status)) return "sin_cambios";

    await tx.update(payments).set({ status: real.status }).where(eq(payments.id, payment.id));
    // Un intento fallido no pisa el estado de un pedido pagado por otro intento
    const [order] = await tx.select().from(orders).where(eq(orders.id, payment.orderId)).for("update");
    if (order.paymentStatus !== "aprobado" || payment.status === "aprobado") {
      await tx.update(orders).set({ paymentStatus: real.status }).where(eq(orders.id, order.id));
    }
    return "actualizado";
}

// Consulta a la pasarela por si el aviso no llegó (o no puede llegar a localhost)
export async function syncOrder(userId: number, orderId: number) {
  const own = await db.select().from(payments).where(and(eq(payments.orderId, orderId), eq(payments.userId, userId)));
  for (const p of own) {
    if (!p.externalId) continue;
    const real = await gatewayFor(p.provider).getPayment(p.externalId);
    await db.transaction((tx) => apply(tx, p.provider, p.externalId!, real));
  }
}
