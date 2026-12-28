import express from "express";
import { productRoutes } from "./routes/product.routes";
import { orderRoutes } from "./routes/order.routes";

export const app = express();

app.use(express.json());
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
