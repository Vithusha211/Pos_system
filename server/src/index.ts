import cors from "cors";
import express from "express";
import { config } from "./config";
import { connectDb } from "./db";
import { errorHandler } from "./middleware/error-handler";
import { apiRouter } from "./routes";
import { UPLOADS_DIR } from "./routes/book-covers";
import { seed } from "./startup-seed";

const app = express();

app.use(
  cors({
    origin: config.corsOrigins.includes("*") ? true : config.corsOrigins,
    credentials: true,
  })
);
app.use(express.json({ limit: "15mb" }));
app.use("/uploads/book-images", express.static(UPLOADS_DIR));

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "book-management-api" });
});

app.use("/api", apiRouter);
app.use(errorHandler);

async function main(): Promise<void> {
  await connectDb();
  await seed();
  app.listen(config.port, () => {
    console.log(`API listening on http://localhost:${config.port}`);
    console.log(`Health: http://localhost:${config.port}/health`);
  });
}

main().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
