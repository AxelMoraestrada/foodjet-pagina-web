import { Request, Response } from "express";
import * as productService from "../services/product.service";

export const list = (_req: Request, res: Response) => {
  res.json(productService.findAll());
};

export const getOne = (req: Request, res: Response) => {
  const product = productService.findById(Number(req.params.id));
  if (!product) {
    res.status(404).json({ message: "Producto no encontrado" });
    return;
  }
  res.json(product);
};
