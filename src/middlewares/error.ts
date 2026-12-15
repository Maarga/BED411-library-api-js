import type { Request, Response, ErrorRequestHandler } from "express";
import { AppError, isPrismaError } from "../errors.js";

export function notFound(req: Request, res: Response) {
  res.status(404).json({ message: "Route not found" });
}

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (err instanceof AppError) {
    res.status(err.status).json({ message: err.message, field: err.field });
    return;
  }

  if (isPrismaError(err, "P2025")) {
    res.status(404).json({ message: "Олдсонгүй" });
    return;
  }

  if (isPrismaError(err, "P2002")) {
    res.status(409).json({ message: "Давхардсан утга байна" });
    return;
  }

  if (isPrismaError(err, "P2003")) {
    res.status(400).json({ message: "Холбоотой өгөгдөл олдсонгүй" });
    return;
  }

  console.error(err);
  res.status(500).json({ message: "Internal server error" });
};