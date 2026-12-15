import type { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../db.js";
import type { CreateBook, UpdateBook, ListQuery, IdParams } from "../schemas/book.js";

function prismaCode(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError ? error.code : undefined;
}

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
      throw { status: 400, message: "authorIds буруу байна" };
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

function getPaging(query: ListQuery) {
  const page = query.page;
  const limit = query.limit;
  return { page, limit, skip: (page - 1) * limit };
}

function searchBooks(q: string) {
  return prisma.book.findMany({
    where: { title: { contains: q, mode: "insensitive" } },
    include: { author: true },
    orderBy: { id: "asc" }
  });
}

export async function list(req: Request, res: Response) {
  const query = req.valid!.query as ListQuery;
  const { page, limit, skip } = getPaging(query);
  const where = buildWhere(query);
  const orderBy = buildOrderBy(query);

  const [books, total] = await Promise.all([
    prisma.book.findMany({ where, orderBy, skip, take: limit, include: { author: true } }),
    prisma.book.count({ where }),
  ]);

  const pages = Math.ceil(total / limit);

  res.json({
    data: books,
    meta: {
      page, limit, total, pages,
      hasNext: page < pages,
      hasPrev: page > 1,
    },
  });
}

export async function search(req: Request, res: Response) {
  const q = req.query.q;

  if (typeof q !== "string" || q === "") {
    res.status(400).json({ message: "q is required" });
    return;
  }

  const books = await searchBooks(q);
  res.json({ count: books.length, data: books });
}

export async function getOne(req: Request, res: Response) {
  const { id } = req.valid!.params as IdParams;

  const book = await prisma.book.findUnique({
    where: { id },
    include: { author: true }
  });

  if (!book) {
    res.status(404).json({ message: "Book not found" });
    return;
  }

  res.json(book);
}

export async function create(req: Request, res: Response) {
  const body = req.valid!.body as CreateBook;

  try {
    const book = await prisma.book.create({
      data: body,
      include: { author: true }
    });

    res.status(201).json(book);
  } catch (error) {
    if (prismaCode(error) === "P2003") {
      res.status(400).json({ message: "Зохиолч олдсонгүй" });
      return;
    }
    throw error;
  }
}

export async function update(req: Request, res: Response) {
  const { id } = req.valid!.params as IdParams;
  const body = req.valid!.body as UpdateBook;

  try {
    const book = await prisma.book.update({
      where: { id },
      data: body
    });

    res.json(book);
  } catch (error) {
    if (prismaCode(error) === "P2025") {
      res.status(404).json({ message: "Book not found" });
      return;
    }
    if (prismaCode(error) === "P2003") {
      res.status(400).json({ message: "Зохиолч олдсонгүй" });
      return;
    }
    throw error;
  }
}

export async function remove(req: Request, res: Response) {
  const { id } = req.valid!.params as IdParams;

  try {
    await prisma.book.delete({ where: { id } });
    res.status(204).end();
  } catch (error) {
    if (prismaCode(error) === "P2025") {
      res.status(404).json({ message: "Book not found" });
      return;
    }
    throw error;
  }
}