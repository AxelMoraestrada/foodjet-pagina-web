import { IncomingHttpHeaders } from "http";

export type PaymentStatus = "pendiente" | "aprobado" | "rechazado" | "expirado" | "reembolsado" | "en_disputa";

// Contrato Strategy: cada pasarela traduce su API a estos tres métodos
export interface PaymentGateway {
  createCheckout(input: { orderId: number; amountCents: number; currency: string; idempotencyKey: string }): Promise<{ externalId: string; url: string }>;
  // Debe lanzar un error si la firma no es válida
  parseWebhook(rawBody: Buffer, headers: IncomingHttpHeaders, query: Record<string, unknown>): { eventId: string; externalId: string } | null;
  // La verdad sobre el pago se consulta a la pasarela, no al aviso
  getPayment(externalId: string): Promise<{ status: PaymentStatus; amountCents: number; currency: string }>;
}

// Un aviso atrasado nunca hace retroceder un pago
const allowed: Record<PaymentStatus, PaymentStatus[]> = {
  pendiente: ["aprobado", "rechazado", "expirado"],
  rechazado: ["aprobado", "expirado"],
  expirado: ["aprobado"],
  aprobado: ["reembolsado", "en_disputa"],
  en_disputa: ["aprobado", "reembolsado"],
  reembolsado: [],
};
export const canMove = (from: PaymentStatus, to: PaymentStatus) => allowed[from].includes(to);
