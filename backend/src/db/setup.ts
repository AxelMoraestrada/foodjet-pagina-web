import { migrate } from "drizzle-orm/node-postgres/migrator";
import { products as seedProducts } from "../data/products";
import { db } from "./index";
import { products } from "./schema";

async function setup() {
  await migrate(db, { migrationsFolder: "drizzle" });
  // Solo inserta los productos que aún no existen (se identifican por nombre)
  const rows = seedProducts.map(({ id, ...product }) => product);
  await db.insert(products).values(rows).onConflictDoNothing();
  console.log("Base de datos lista");
}

setup()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$client.end());
