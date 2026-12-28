import { products } from "../data/products";

export const findAll = () => products;

export const findById = (id: number) => products.find((p) => p.id === id);
