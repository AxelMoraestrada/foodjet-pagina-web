import { Router } from "express";
import { getOne, list } from "../controllers/product.controller";

export const productRoutes = Router();

productRoutes.get("/", list);
productRoutes.get("/:id", getOne);
