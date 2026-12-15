import type { Request, Response } from "express";
import { prisma } from "../db.js";
import { notFound, conflict } from "../errors.js";
import { getValid } from "../utils/valid.js";
import { toPage } from "../utils/page.js";
import type { CreateAuthor, PageQuery } from "../schemas/author.js";
import type { IdParams } from "../schemas/book.js";

// GET /authors
export async function getAuthors(req: Request, res: Response) {
  const { page, limit } = getValid<PageQuery>(req, "query");

  const [authors, total] = await Promise.all([
    prisma.author.findMany({ orderBy: { id: "asc" }, skip: (page - 1) * limit, take: limit }),
    prisma.author.count(),
  ]);

  res.json(toPage(authors, total, page, limit));
}

// GET /authors/:id
export async function getAuthor(req: Request, res: Response) {
  const { id } = getValid<IdParams>(req, "params");

  const author = await prisma.author.findUnique({ where: { id } });

  if (!author) {
    throw notFound("Зохиолч");
  }

  res.json(author);
}

// POST /authors
export async function createAuthor(req: Request, res: Response) {
  const body = getValid<CreateAuthor>(req);

  const author = await prisma.author.create({ data: body });
  res.status(201).json(author);
}

// GET /authors/:id/books
export async function getAuthorBooks(req: Request, res: Response) {
  const { id } = getValid<IdParams>(req, "params");
  const { page, limit } = getValid<PageQuery>(req, "query");

  const author = await prisma.author.findUnique({ where: { id } });
  if (!author) {
    throw notFound("Зохиолч");
  }

  const where = { authorId: id };
  const [books, total] = await Promise.all([
    prisma.book.findMany({ where, orderBy: { id: "asc" }, skip: (page - 1) * limit, take: limit }),
    prisma.book.count({ where }),
  ]);

  res.json(toPage(books, total, page, limit));
}

// DELETE /authors/:id
export async function deleteAuthor(req: Request, res: Response) {
  const { id } = getValid<IdParams>(req, "params");

  const count = await prisma.book.count({ where: { authorId: id } });
  if (count > 0) {
    throw conflict("Номтой зохиолчийг устгахгүй");
  }

  await prisma.author.delete({ where: { id } });
  res.status(204).end();
}