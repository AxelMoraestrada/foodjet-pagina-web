import { asc, eq } from "drizzle-orm";
import { db } from "../db";
import { products } from "../db/schema";

export const findAll = () => db.select().from(products).orderBy(asc(products.id));

export const findById = async (id: number) => {
  const [product] = await db.select().from(products).where(eq(products.id, id));
  return product;
};
