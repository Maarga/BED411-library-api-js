import { prisma } from "../db.js";

function parseId(req) {
  const id = Number(req.params.id);
  return Number.isInteger(id) ? id : null;
}

function buildWhere(query) {
  const where = {};

  if (query.authorId) {
    const id = Number(query.authorId);
    if (Number.isNaN(id)) {
      throw { status: 400, message: "authorId тоо байх ёстой" };
    }
    where.authorId = id;
  }

  if (query.available) {
    where.isAvailable = query.available === "true";
  }

  if (query.q) {
    where.title = { contains: query.q, mode: "insensitive" };
  }

  if (query.author) {
    where.author = { name: { contains: query.author, mode: "insensitive" } };
  }

  const price = {};
  if (query.minPrice) price.gte = Number(query.minPrice);
  if (query.maxPrice) price.lte = Number(query.maxPrice);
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

function buildOrderBy(query) {
  const allowed = ["title", "price", "createdAt"];
  const sort  = allowed.includes(query.sort) ? query.sort : "createdAt";
  const order = query.order === "asc" ? "asc" : "desc";
  return { [sort]: order };
}

function getPaging(query) {
  const page  = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Number(query.limit) || 10);
  return { page, limit, skip: (page - 1) * limit };
}

function searchBooks(q) {
  return prisma.book.findMany({
    where: { title: { contains: q, mode: "insensitive" } },
    include: { author: true },
    orderBy: { id: "asc" }
  });
}

export async function list(req, res) {
  const { page, limit, skip } = getPaging(req.query);
  const where = buildWhere(req.query);
  const orderBy = buildOrderBy(req.query);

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

export async function search(req, res) {
  const q = req.query.q;

  if (!q) {
    return res.status(400).json({ message: "q is required" });
  }

  const books = await searchBooks(q);
  res.json({ count: books.length, data: books });
}

export async function getOne(req, res) {
  const id = parseId(req);

  if (id === null) {
    return res.status(400).json({ message: "Invalid id" });
  }

  const book = await prisma.book.findUnique({
    where: { id },
    include: { author: true } // NEW
  });

  if (!book) {
    return res.status(404).json({ message: "Book not found" });
  }

  res.json(book);
}

export async function create(req, res) {
  const { title, price, authorId } = req.body; // NEW: authorId

  // NEW: authorId must be a number
  if (!title || typeof price !== "number" || typeof authorId !== "number") {
    return res
      .status(400)
      .json({ message: "title, price and authorId are required" });
  }

  // NEW: try/catch for P2003 (that author doesn't exist)
  try {
    const book = await prisma.book.create({
      data: { title, price, authorId },
      include: { author: true }
    });

    res.status(201).json(book);
  } catch (error) {
    if (error.code === "P2003") {
      return res.status(400).json({ message: "Зохиолч олдсонгүй" });
    }
    throw error;
  }
}

export async function update(req, res) {
  const id = parseId(req);

  if (id === null) {
    return res.status(400).json({ message: "Invalid id" });
  }

  const { id: _id, createdAt: _createdAt, ...changes } = req.body;

  try {
    const book = await prisma.book.update({
      where: { id },
      data: changes
    });

    res.json(book);
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ message: "Book not found" });
    }
    // NEW: PATCH with an authorId that doesn't exist
    if (error.code === "P2003") {
      return res.status(400).json({ message: "Зохиолч олдсонгүй" });
    }
    throw error;
  }
}

export async function remove(req, res) {
  const id = parseId(req);

  if (id === null) {
    return res.status(400).json({ message: "Invalid id" });
  }

  try {
    await prisma.book.delete({ where: { id } });
    res.status(204).end();
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ message: "Book not found" });
    }
    throw error;
  }
}