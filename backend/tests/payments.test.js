const { test, before, after } = require("node:test");
const assert = require("node:assert");
process.env.PAYMENTS_FAKE = "true";
process.env.JWT_SECRET ??= "clave_solo_para_pruebas_1234567890abc";
const { app } = require("../dist/app");
const { db } = require("../dist/db");
const { fakePayments, sign } = require("../dist/payments/gateways/fake");

let server, url, token, orderId, externalId;
const post = async (path, body, headers = {}) => {
  const res = await fetch(url + path, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body });
  return { status: res.status, data: await res.json() };
};
const json = (value) => JSON.stringify(value);
const checkout = (key) => post("/payments/checkout", json({ orderId, provider: "fake" }), { Authorization: `Bearer ${token}`, "Idempotency-Key": key });
const webhook = (eventId, signature) => {
  const body = json({ eventId: `${externalId}-${eventId}`, externalId });
  return post("/webhooks/fake", body, { "x-fake-signature": signature ?? sign(body) });
};

before(async () => {
  server = app.listen(0);
  url = `http://127.0.0.1:${server.address().port}/api`;
  const user = await post("/auth/register", json({ name: "Prueba", email: `p${Date.now()}@test.com`, password: "12345678", accept: "on" }));
  token = user.data.token;
  const order = await post("/orders", json({ customer: "P", phone: "999888777", address: "x", payment: "yape", items: [{ id: 1, quantity: 1 }] }), { Authorization: `Bearer ${token}` });
  orderId = order.data.id;
});
after(async () => { server.close(); await db.$client.end(); });

test("el doble clic crea un solo pago", async () => {
  const [a, b] = await Promise.all([checkout("clave-0001"), checkout("clave-0001")]);
  assert.strictEqual(a.data.url, b.data.url);
  externalId = a.data.url.split("/").pop();
  assert.strictEqual(fakePayments.size, 1);
});
test("rechaza una firma falsa", async () => {
  assert.strictEqual((await webhook("e0", "falsa")).status, 400);
});
test("no aprueba un monto alterado", async () => {
  const real = fakePayments.get(externalId);
  fakePayments.set(externalId, { ...real, status: "aprobado", amountCents: 100 });
  assert.strictEqual((await webhook("e1")).data.result, "monto_distinto");
  fakePayments.set(externalId, { ...real, status: "aprobado" });
});
test("procesa un aviso una sola vez", async () => {
  assert.strictEqual((await webhook("e2")).data.result, "actualizado");
  assert.strictEqual((await webhook("e2")).data.result, "duplicado");
});
test("un aviso atrasado no revierte el pago", async () => {
  fakePayments.get(externalId).status = "rechazado";
  assert.strictEqual((await webhook("e3")).data.result, "sin_cambios");
  assert.strictEqual((await checkout("clave-0002")).status, 409);
});
