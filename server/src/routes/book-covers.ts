import { Router } from "express";
import * as fs from "fs";
import * as path from "path";
import { BookModel } from "../models";
import { requireAuth } from "../middleware/auth";

export const UPLOADS_DIR = path.join(__dirname, "../../uploads/book-images");

function ensureUploadsDir(): void {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

export const bookCoversRouter = Router();

bookCoversRouter.use(requireAuth);

/** Upload cover as base64 JSON (used by Electron). */
bookCoversRouter.post("/:id/cover", async (req, res, next) => {
  try {
    const { data, mimeType } = req.body as { data?: string; mimeType?: string };
    if (!data || !mimeType) {
      res.status(400).json({ error: "data and mimeType are required" });
      return;
    }
    const ext = EXT_BY_MIME[mimeType];
    if (!ext) {
      res.status(400).json({ error: "Unsupported image type" });
      return;
    }

    ensureUploadsDir();
    const fileName = `${req.params.id}${ext}`;
    const filePath = path.join(UPLOADS_DIR, fileName);
    fs.writeFileSync(filePath, Buffer.from(data, "base64"));

    const imagePath = `/uploads/book-images/${fileName}`;
    const updated = await BookModel.findOneAndUpdate(
      { id: req.params.id },
      { $set: { imagePath, updatedAt: new Date().toISOString() } },
      { new: true }
    ).lean();

    if (!updated) {
      res.status(404).json({ error: "Book not found" });
      return;
    }

    const { _id, ...book } = updated;
    res.json({ ok: true, imagePath, book });
  } catch (err) {
    next(err);
  }
});
