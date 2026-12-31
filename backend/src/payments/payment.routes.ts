import express, { Response, Router } from "express";
import { requireAuth } from "../middlewares/auth";
import { handleWebhook, PaymentError, startCheckout, syncOrder } from "./payment.service";

const fail = (res: Response, error: unknown) => {
  if (!(error instanceof PaymentError)) throw error;
  res.status(error.status).json({ message: error.message });
};

export const paymentRoutes = Router();
paymentRoutes.post("/checkout", requireAuth, async (req, res) => {
  const orderId = Number(req.body?.orderId);
  const key = String(req.headers["idempotency-key"] ?? "");
  if (!Number.isInteger(orderId) || orderId < 1 || orderId > 1e9 || !/^[\w-]{8,64}$/.test(key)) {
    return void res.status(400).json({ message: "Solicitud no válida" });
  }
  try {
    res.json(await startCheckout(res.locals.user.id, orderId, String(req.body.provider), key));
  } catch (error) {
    fail(res, error);
  }
});

paymentRoutes.post("/sync/:orderId", requireAuth, async (req, res) => {
  const orderId = Number(req.params.orderId);
  if (!Number.isInteger(orderId) || orderId < 1 || orderId > 1e9) return void res.status(400).json({ message: "Pedido no válido" });
  try {
    await syncOrder(res.locals.user.id, orderId);
    res.json({ ok: true });
  } catch (error) {
    fail(res, error);
  }
});

// El cuerpo llega sin convertir: las firmas se verifican sobre los bytes originales
export const webhookRoutes = Router();
webhookRoutes.post("/:provider", express.raw({ type: "*/*" }), async (req, res) => {
  try {
    res.json({ result: await handleWebhook(String(req.params.provider), req.body, req.headers, req.query) });
  } catch (error) {
    fail(res, error);
  }
});
