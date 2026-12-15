import type { Request, Response, NextFunction } from "express";

type HttpError = { status?: number; message?: string };

export function notFound(req: Request, res: Response) {
  res.status(404).json({ message: "Route not found" });
}

export function errorHandler(err: HttpError, req: Request, res: Response, next: NextFunction) {
  const status = err.status ?? 500;
  if (status === 500) console.error(err);
  res.status(status).json({ message: err.message ?? "Internal server error" });
}