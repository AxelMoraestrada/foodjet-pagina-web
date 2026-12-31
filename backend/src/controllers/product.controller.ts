import { Request, Response } from "express";
import * as productService from "../services/product.service";

export const list = async (_req: Request, res: Response) => {
  res.json(await productService.findAll());
};

export const getOne = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const product = Number.isInteger(id) && id > 0 && id <= 2147483647
    ? await productService.findById(id)
    : null;
  if (!product) {
    res.status(404).json({ message: "Producto no encontrado" });
    return;
  }
  res.json(product);
};
