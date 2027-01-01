import { paymentRoutes, webhookRoutes } from "./payments/payment.routes";
import { adminRoutes } from "./routes/admin.routes";
import express from "express";
import { authRoutes } from "./routes/auth.routes";
import { productRoutes } from "./routes/product.routes";
import { orderRoutes } from "./routes/order.routes";

export const app = express();
// En la nube, la IP real llega a través del proxy (lo usa el límite de intentos)
if (process.env.RENDER) app.set("trust proxy", 1);
// En la demo pública, la API también entrega la web compilada
if (process.env.PUBLIC_DIR) app.use(express.static(process.env.PUBLIC_DIR));

app.use("/api/webhooks", webhookRoutes); // antes de express.json()
app.use(express.json());
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/payments", paymentRoutes);
