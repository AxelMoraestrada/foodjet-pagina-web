import { paymentRoutes, webhookRoutes } from "./payments/payment.routes";
import { adminRoutes } from "./routes/admin.routes";
import express from "express";
import { authRoutes } from "./routes/auth.routes";
import { productRoutes } from "./routes/product.routes";
import { orderRoutes } from "./routes/order.routes";

export const app = express();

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
