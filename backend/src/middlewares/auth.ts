import { RequestHandler } from "express";
import jwt from "jsonwebtoken";

export const secret = process.env.JWT_SECRET ?? "";
if (secret.length < 32) throw new Error("JWT_SECRET debe tener al menos 32 caracteres");

export const requireAuth: RequestHandler = (req, res, next) => {
  try {
    res.locals.user = jwt.verify(req.headers.authorization?.replace("Bearer ", "") ?? "", secret);
    next();
  } catch {
    res.status(401).json({ message: "Inicia sesión para continuar" });
  }
};

// Para las rutas del panel de administración
export const requireAdmin: RequestHandler = (_req, res, next) => {
  if (res.locals.user?.role !== "admin") {
    res.status(403).json({ message: "Solo para administradores" });
    return;
  }
  next();
};
