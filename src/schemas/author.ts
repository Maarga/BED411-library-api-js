// src/schemas/author.ts
import { z } from "zod";

export const createAuthorSchema = z.object({
  name: z.string().trim().min(1, "name хоосон байна"),
  email: z.string().email("email буруу хэлбэртэй"),
}).strict();

export const pageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type CreateAuthor = z.infer<typeof createAuthorSchema>;
export type PageQuery = z.infer<typeof pageQuerySchema>;