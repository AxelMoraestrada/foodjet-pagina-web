import Stripe from "stripe";
import { PaymentGateway } from "../gateway";

const client = () => new Stripe(process.env.STRIPE_SECRET_KEY!, { timeout: 10_000 });

// Stripe Checkout: el comprador paga en una página de Stripe
export const stripeGateway: PaymentGateway = {
  async createCheckout({ orderId, amountCents, currency, idempotencyKey }) {
    const appUrl = process.env.APP_URL || "http://localhost:8080";
    const session = await client().checkout.sessions.create(
      {
        mode: "payment",
        client_reference_id: String(orderId),
        line_items: [{ quantity: 1, price_data: { currency: currency.toLowerCase(), unit_amount: amountCents, product_data: { name: `Pedido ${orderId} de FoodJet` } } }],
        success_url: appUrl,
        cancel_url: appUrl,
      },
      { idempotencyKey },
    );
    return { externalId: session.id, url: session.url! };
  },
  parseWebhook(rawBody, headers) {
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret) throw new Error("Falta STRIPE_WEBHOOK_SECRET");
    const event = Stripe.webhooks.constructEvent(rawBody, String(headers["stripe-signature"] ?? ""), secret);
    // Los demás tipos de evento se ignoran
    if (!event.type.startsWith("checkout.session.")) return null;
    return { eventId: event.id, externalId: (event.data.object as { id: string }).id };
  },
  async getPayment(externalId) {
    const session: any = await client().checkout.sessions.retrieve(externalId, { expand: ["payment_intent.latest_charge"] });
    const charge = session.payment_intent?.latest_charge;
    const status = charge?.disputed ? "en_disputa"
      : charge?.refunded ? "reembolsado"
      : session.payment_status === "paid" ? "aprobado"
      : session.status === "expired" ? "expirado"
      : "pendiente";
    return { status, amountCents: session.amount_total, currency: session.currency.toUpperCase() };
  },
};
