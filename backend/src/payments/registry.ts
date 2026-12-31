import { PaymentGateway } from "./gateway";
import { fakeGateway } from "./gateways/fake";

// Aquí se registran Mercado Pago y Stripe
const gateways = new Map<string, PaymentGateway>();
if (process.env.PAYMENTS_FAKE === "true" && process.env.NODE_ENV !== "production") gateways.set("fake", fakeGateway);

export const getGateway = (name: string) => gateways.get(name);
