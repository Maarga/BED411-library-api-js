import type { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../db.js";

function parseId(req: Request<{ id: string }>) {
  const id = Number(req.params.id);
  return Number.isInteger(id) ? id : null;
}

// GET /authors
export async function getAuthors(req: Request, res: Response) {
  const authors = await prisma.author.findMany({ orderBy: { id: "asc" } });
  res.json({ count: authors.length, data: authors });
}

// GET /authors/:id
export async function getAuthor(req: Request<{ id: string }>, res: Response) {
  const id = parseId(req);

  if (id === null) {
    res.status(400).json({ message: "Invalid id" });
    return;
  }

  const author = await prisma.author.findUnique({ where: { id } });

  if (!author) {
    res.status(404).json({ message: "Зохиолч олдсонгүй" });
    return;
  }

  res.json(author);
}

// POST /authors
export async function createAuthor(req: Request, res: Response) {
  const { name, email } = req.body as { name?: string; email?: string };

  if (!name || !email) {
    res.status(400).json({ message: "name and email are required" });
    return;
  }

  try {
    const author = await prisma.author.create({ data: { name, email } });
    res.status(201).json(author);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      res.status(409).json({ message: "Email already exists" });
      return;
    }
    throw error;
  }
}

// GET /authors/:id/books
export async function getAuthorBooks(req: Request<{ id: string }>, res: Response) {
  const authorId = parseId(req);

  if (authorId === null) {
    res.status(400).json({ message: "Invalid id" });
    return;
  }

  const author = await prisma.author.findUnique({
    where: { id: authorId },
    include: { books: true },
  });

  if (!author) {
    res.status(404).json({ message: "Зохиолч олдсонгүй" });
    return;
  }

  res.json(author.books);
}