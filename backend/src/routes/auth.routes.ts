import { compare, hash } from "bcryptjs";
import { eq } from "drizzle-orm";
import { Response, Router } from "express";
import { rateLimit } from "express-rate-limit";
import jwt from "jsonwebtoken";
import { db } from "../db";
import { users } from "../db/schema";
import { secret } from "../middlewares/auth";

export const authRoutes = Router();
authRoutes.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, skipSuccessfulRequests: true }));

const read = (body: any) => ({
  name: String(body?.name ?? "").trim().slice(0, 80),
  email: String(body?.email ?? "").trim().toLowerCase().slice(0, 120),
  password: String(body?.password ?? ""),
});

function session(res: Response, u: typeof users.$inferSelect) {
  const user = { id: u.id, name: u.name, role: u.role };
  res.json({ user, token: jwt.sign(user, secret, { expiresIn: "8h" }) });
}

authRoutes.post("/register", async (req, res) => {
  const { name, email, password } = read(req.body);
  if (!name || !/^\S+@\S+\.\S+$/.test(email) || password.length < 8 || password.length > 72) {
    res.status(400).json({ message: "Escribe tu nombre, un correo válido y una contraseña de 8 caracteres o más" });
    return;
  }
  if (req.body?.accept !== "on") {
    res.status(400).json({ message: "Debes aceptar los Términos y la Política de Privacidad" });
    return;
  }
  // El rol nunca se toma del navegador: todo registro es "user"
  const [user] = await db.insert(users).values({ name, email, passwordHash: await hash(password, 12), termsAcceptedAt: new Date() }).onConflictDoNothing().returning();
  if (!user) {
    res.status(409).json({ message: "Ese correo ya tiene una cuenta" });
    return;
  }
  session(res, user);
});

authRoutes.post("/login", async (req, res) => {
  const { email, password } = read(req.body);
  const [user] = await db.select().from(users).where(eq(users.email, email));
  if (!user || !(await compare(password, user.passwordHash))) {
    res.status(401).json({ message: "Correo o contraseña incorrectos" });
    return;
  }
  session(res, user);
});
