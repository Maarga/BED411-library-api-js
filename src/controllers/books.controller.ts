import type { Request, Response } from "express";
import type { Prisma } from "@prisma/client";
import { prisma } from "../db.js";
import { notFound, badRequest } from "../errors.js";
import { getValid } from "../utils/valid.js";
import { toPage } from "../utils/page.js";
import type { CreateBook, UpdateBook, ListQuery, IdParams } from "../schemas/book.js";

function buildWhere(query: ListQuery): Prisma.BookWhereInput {
  const where: Prisma.BookWhereInput = {};

  if (query.authorId !== undefined) where.authorId = query.authorId;

  if (query.available) {
    where.isAvailable = query.available === "true";
  }

  if (query.q) {
    where.title = { contains: query.q, mode: "insensitive" };
  }

  if (query.author) {
    where.author = { name: { contains: query.author, mode: "insensitive" } };
  }

  const price: Prisma.IntFilter = {};
  if (query.minPrice !== undefined) price.gte = query.minPrice;
  if (query.maxPrice !== undefined) price.lte = query.maxPrice;
  if (Object.keys(price).length > 0) {
    where.price = price;
  }

  if (query.authorIds) {
    const ids = query.authorIds.split(",").map(Number);   // "1,3" → [1, 3]
    if (ids.some(Number.isNaN)) {
      throw badRequest("authorIds буруу байна", "authorIds");
    }
    where.authorId = { in: ids };
  }

  return where;
}

function buildOrderBy(query: ListQuery): Prisma.BookOrderByWithRelationInput {
  const orderBy: Prisma.BookOrderByWithRelationInput = {};
  orderBy[query.sort] = query.order;
  return orderBy;
}

export async function list(req: Request, res: Response) {
  const query = getValid<ListQuery>(req, "query");
  const { page, limit } = query;
  const where = buildWhere(query);
  const orderBy = buildOrderBy(query);

  const [books, total] = await Promise.all([
    prisma.book.findMany({
      where, orderBy, skip: (page - 1) * limit, take: limit, include: { author: true },
    }),
    prisma.book.count({ where }),
  ]);

  res.json(toPage(books, total, page, limit));
}

export async function search(req: Request, res: Response) {
  const q = req.query.q;

  if (typeof q !== "string" || q === "") {
    throw badRequest("q is required", "q");
  }

  const books = await prisma.book.findMany({
    where: { title: { contains: q, mode: "insensitive" } },
    include: { author: true },
    orderBy: { id: "asc" },
  });
  res.json({ count: books.length, data: books });
}

export async function getOne(req: Request, res: Response) {
  const { id } = getValid<IdParams>(req, "params");

  const book = await prisma.book.findUnique({
    where: { id },
    include: { author: true },
  });

  if (!book) {
    throw notFound("Ном");
  }

  res.json(book);
}

export async function create(req: Request, res: Response) {
  const body = getValid<CreateBook>(req);

  const book = await prisma.book.create({
    data: body,
    include: { author: true },
  });

  res.status(201).json(book);
}

export async function update(req: Request, res: Response) {
  const { id } = getValid<IdParams>(req, "params");
  const body = getValid<UpdateBook>(req);

  const book = await prisma.book.update({
    where: { id },
    data: body,
  });

  res.json(book);
}

export async function remove(req: Request, res: Response) {
  const { id } = getValid<IdParams>(req, "params");

  await prisma.book.delete({ where: { id } });
  res.status(204).end();
}