import "dotenv/config";
import express from "express";
import booksRouter from "./routes/books.router.js";
import authorsRouter from "./routes/authors.router.js";
import authRouter from "./routes/auth.router.js"; 
import { logger } from "./middlewares/logger.js";
import { notFound, errorHandler } from "./middlewares/error.js";
import swaggerUi from "swagger-ui-express";
import YAML from "yaml";
import fs from "node:fs";


const spec = YAML.parse(fs.readFileSync("./openapi.yaml", "utf8"));


const app = express();
const PORT = process.env.PORT ?? 3000;

app.use(express.json());
app.use(logger);


app.get("/", (req, res) => {
  res.json({ message: "Library API", version: "1.0.0" });
});

app.get("/health", (req, res) => {
  res.json({ status: "ok", uptime: process.uptime() });
});

app.use("/docs", swaggerUi.serve, swaggerUi.setup(spec));
app.use("/auth", authRouter);
app.use("/books", booksRouter);
app.use("/authors", authorsRouter);

app.use(notFound);
app.use(errorHandler);

app.listen(PORT, (error) => {
  if (error) throw error;
  console.log(`http://localhost:${PORT}`);
});