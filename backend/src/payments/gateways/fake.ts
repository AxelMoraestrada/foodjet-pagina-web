import { createHmac, timingSafeEqual } from "crypto";
import { PaymentGateway, PaymentStatus } from "../gateway";

// Pasarela simulada, solo para pruebas
export const fakePayments = new Map<string, { status: PaymentStatus; amountCents: number; currency: string }>();
export const sign = (body: string | Buffer) => createHmac("sha256", "secreto-de-prueba").update(body).digest("hex");

export const fakeGateway: PaymentGateway = {
  async createCheckout({ amountCents, currency, idempotencyKey }) {
    const externalId = `fake_${idempotencyKey}`;
    fakePayments.set(externalId, { status: "pendiente", amountCents, currency });
    return { externalId, url: `https://pago.invalid/${externalId}` };
  },
  parseWebhook(rawBody, headers) {
    const received = Buffer.from(String(headers["x-fake-signature"] ?? ""));
    const expected = Buffer.from(sign(rawBody));
    if (received.length !== expected.length || !timingSafeEqual(received, expected)) throw new Error("Firma no válida");
    return JSON.parse(rawBody.toString());
  },
  async getPayment(externalId) {
    const payment = fakePayments.get(externalId);
    if (!payment) throw new Error("Pago desconocido");
    return payment;
  },
};
