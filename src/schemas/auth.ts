// src/schemas/auth.ts
import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email("email буруу хэлбэртэй"),
  name: z.string().trim().min(1, "name хоосон байна"),
  password: z.string().min(8, "password дор хаяж 8 тэмдэгт"),
}).strict();

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("email буруу хэлбэртэй"),
  password: z.string().min(1, "password хоосон байна"),
}).strict();

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;