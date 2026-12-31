import { hash } from "bcryptjs";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { products as seedProducts } from "../data/products";
import { db } from "./index";
import { products, users } from "./schema";

async function setup() {
  await migrate(db, { migrationsFolder: "drizzle" });
  // Solo inserta los productos que aún no existen (se identifican por nombre)
  const rows = seedProducts.map(({ id, ...product }) => product);
  // Solo en una base vacía, para no revivir productos borrados desde el panel
  if ((await db.$count(products)) === 0) await db.insert(products).values(rows);
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (ADMIN_EMAIL && ADMIN_PASSWORD) {
    // Crea el administrador una sola vez, con los datos del archivo .env
    await db
      .insert(users)
      .values({ name: "Administrador", email: ADMIN_EMAIL.toLowerCase(), passwordHash: await hash(ADMIN_PASSWORD, 12), role: "admin" })
      .onConflictDoNothing();
  }
  console.log("Base de datos lista");
}

setup()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$client.end());
