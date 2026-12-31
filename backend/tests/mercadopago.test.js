const { test } = require("node:test");
const assert = require("node:assert");
const { createHmac } = require("node:crypto");
const { mercadoPagoGateway: mp } = require("../dist/payments/gateways/mercadopago");

test("crea la order con monto e idempotencia", async (t) => {
  let sent;
  t.mock.method(global, "fetch", async (url, init) => {
    sent = { url, init };
    return { ok: true, json: async () => ({ id: "ORD1", checkout_url: "https://mp.invalid/1" }) };
  });
  const result = await mp.createCheckout({ orderId: 5, amountCents: 2390, currency: "PEN", idempotencyKey: "clave-1" });
  assert.strictEqual(result.externalId, "ORD1");
  assert.strictEqual(JSON.parse(sent.init.body).total_amount, "23.90");
  assert.strictEqual(sent.init.headers["X-Idempotency-Key"], "clave-1");
});

test("verifica la firma del webhook", () => {
  process.env.MP_WEBHOOK_SECRET = "secreto";
  const v1 = createHmac("sha256", "secreto").update("id:ord1;request-id:r1;ts:10;").digest("hex");
  const body = Buffer.from('{"action":"order.processed"}');
  const headers = { "x-signature": `ts=10,v1=${v1}`, "x-request-id": "r1" };
  assert.strictEqual(mp.parseWebhook(body, headers, { "data.id": "ORD1" }).externalId, "ORD1");
  assert.throws(() => mp.parseWebhook(body, headers, { "data.id": "OTRA" }));
});
