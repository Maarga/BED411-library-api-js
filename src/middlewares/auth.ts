// src/middlewares/auth.ts
import type { RequestHandler } from "express";
import type { Role } from "@prisma/client";
import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../config.js";
import { unauthorized, forbidden } from "../errors.js";

export const auth: RequestHandler = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) throw unauthorized();

  try {
    const payload = jwt.verify(header.slice(7), JWT_SECRET);
    if (typeof payload === "string" || !payload.sub) throw unauthorized();
    req.user = { id: Number(payload.sub), role: payload.role as Role };
  } catch {
    throw unauthorized();
  }

  next();
};

export const requireRole = (...roles: Role[]): RequestHandler =>
  (req, res, next) => {
    if (!req.user) throw unauthorized();
    if (!roles.includes(req.user.role)) throw forbidden();
    next();
  };