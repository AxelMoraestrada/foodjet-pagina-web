import { createHmac, timingSafeEqual } from "crypto";
import { PaymentGateway, PaymentStatus } from "../gateway";

// Checkout Pro con la API de Orders
async function api(path: string, init: RequestInit = {}) {
  const response = await fetch(`https://api.mercadopago.com${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}`, "Content-Type": "application/json", ...init.headers },
    signal: AbortSignal.timeout(10_000),
  });
  const data: any = await response.json();
  if (!response.ok) throw new Error(`Mercado Pago ${response.status}: ${JSON.stringify(data)}`);
  return data;
}

const statuses: Record<string, PaymentStatus> = {
  processed: "aprobado", failed: "rechazado", expired: "expirado", canceled: "expirado",
  refunded: "reembolsado", charged_back: "en_disputa",
};

export const mercadoPagoGateway: PaymentGateway = {
  async createCheckout({ orderId, amountCents, idempotencyKey }) {
    const total = (amountCents / 100).toFixed(2);
    const appUrl = process.env.APP_URL ?? "";
    const order = await api("/v1/orders", {
      method: "POST",
      headers: { "X-Idempotency-Key": idempotencyKey },
      body: JSON.stringify({
        type: "online",
        processing_mode: "manual",
        external_reference: `foodjet-${orderId}`,
        total_amount: total,
        items: [{ title: `Pedido ${orderId} de FoodJet`, quantity: 1, unit_price: total }],
        // El regreso automático necesita una dirección pública con HTTPS
        ...(appUrl.startsWith("https://") && { config: { online: { success_url: appUrl, auto_return: "approved" } } }),
      }),
    });
    return { externalId: order.id, url: order.checkout_url };
  },
  parseWebhook(rawBody, headers, query) {
    const secret = process.env.MP_WEBHOOK_SECRET;
    if (!secret) throw new Error("Falta MP_WEBHOOK_SECRET");
    const parts = Object.fromEntries(String(headers["x-signature"] ?? "").split(",").map((p) => p.trim().split("=")));
    const id = String(query["data.id"] ?? "");
    const requestId = String(headers["x-request-id"] ?? "");
    const received = Buffer.from(String(parts.v1 ?? ""));
    const valid = [id, id.toLowerCase()].some((value) => {
      const expected = Buffer.from(createHmac("sha256", secret).update(`id:${value};request-id:${requestId};ts:${parts.ts};`).digest("hex"));
      return received.length === expected.length && timingSafeEqual(received, expected);
    });
    if (!id || !valid) throw new Error("Firma no válida");
    const action = JSON.parse(rawBody.toString()).action;
    return { eventId: `${id}:${action}:${requestId}`, externalId: id };
  },
  async getPayment(externalId) {
    const order = await api(`/v1/orders/${encodeURIComponent(externalId)}`);
    return {
      status: statuses[order.status] ?? "pendiente",
      amountCents: Math.round(Number(order.total_amount) * 100),
      currency: order.currency ?? "PEN",
    };
  },
};
