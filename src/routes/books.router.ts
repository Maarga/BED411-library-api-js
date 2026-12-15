import { Router } from "express";
import * as c from "../controllers/books.controller.js";
import { validate } from "../middlewares/validate.js";
import { auth, requireRole } from "../middlewares/auth.js";
import {
  createBookSchema,
  updateBookSchema,
  listQuerySchema,
  idParams,
} from "../schemas/book.js";

const router = Router();

router.get("/", validate(listQuerySchema, "query"), c.list);
router.get("/search", c.search);
router.get("/:id", validate(idParams, "params"), c.getOne);
router.post("/", auth, validate(createBookSchema), c.create);
router.patch("/:id", auth, validate(idParams, "params"), validate(updateBookSchema), c.update);
router.delete("/:id", auth, requireRole("ADMIN"), validate(idParams, "params"), c.remove);

export default router;