// src/schemas/book.ts
import { z } from "zod";

export const createBookSchema = z.object({
  title: z.string().trim().min(1, "title хоосон байна"),
  price: z.number({
    required_error: "price заавал",
    invalid_type_error: "price тоо байх ёстой",
  }).int().positive("price эерэг тоо байх ёстой"),
  authorId: z.number().int(),
}).strict();

export const updateBookSchema = createBookSchema
  .extend({ isAvailable: z.boolean() })
  .partial();

export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  sort: z.enum(["title", "price", "createdAt"]).default("createdAt"),
  order: z.enum(["asc", "desc"]).default("desc"),
  q: z.string().optional(),
  authorId: z.coerce.number().int().optional(),
  available: z.enum(["true", "false"]).optional(),
  author: z.string().optional(),
  minPrice: z.coerce.number().int().optional(),
  maxPrice: z.coerce.number().int().optional(),
  authorIds: z.string().optional(),
});

export const idParams = z.object({
  id: z.coerce.number().int().positive(),
});

export type CreateBook = z.infer<typeof createBookSchema>;
export type UpdateBook = z.infer<typeof updateBookSchema>;
export type ListQuery = z.infer<typeof listQuerySchema>;
export type IdParams = z.infer<typeof idParams>;