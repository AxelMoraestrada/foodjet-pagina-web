import { PaymentGateway } from "./gateway";
import { mercadoPagoGateway } from "./gateways/mercadopago";
import { stripeGateway } from "./gateways/stripe";
import { fakeGateway } from "./gateways/fake";

// Aquí se registran Mercado Pago y Stripe
const gateways = new Map<string, PaymentGateway>();
if (process.env.PAYMENTS_FAKE === "true" && process.env.NODE_ENV !== "production") gateways.set("fake", fakeGateway);

if (process.env.MP_ACCESS_TOKEN) gateways.set("mercadopago", mercadoPagoGateway);

if (process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_")) gateways.set("stripe", stripeGateway);

export const getGateway = (name: string) => gateways.get(name);
