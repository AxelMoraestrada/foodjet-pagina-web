const { test } = require("node:test");
const assert = require("node:assert");
const Stripe = require("stripe");
const { stripeGateway } = require("../dist/payments/gateways/stripe");

test("Stripe: verifica la firma e ignora eventos ajenos", () => {
  const secret = "whsec_prueba";
  process.env.STRIPE_WEBHOOK_SECRET = secret;
  const parse = (type, signWith = secret) => {
    const payload = JSON.stringify({ id: "evt_1", type, data: { object: { id: "cs_test_1" } } });
    const header = Stripe.webhooks.generateTestHeaderString({ payload, secret: signWith });
    return stripeGateway.parseWebhook(Buffer.from(payload), { "stripe-signature": header }, {});
  };
  assert.strictEqual(parse("checkout.session.completed").externalId, "cs_test_1");
  assert.strictEqual(parse("payment_intent.created"), null);
  assert.throws(() => parse("checkout.session.completed", "whsec_otro"));
});
