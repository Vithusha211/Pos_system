import { app, dialog, BrowserWindow } from "electron";
import * as fs from "fs";
import * as path from "path";

export const BOOK_IMAGES_REL_DIR = "book-images";

const MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

function mimeForExt(ext: string): string {
  return MIME[ext.toLowerCase()] ?? "application/octet-stream";
}

function isSupportedImageFile(filePath: string): boolean {
  return Boolean(MIME[path.extname(filePath).toLowerCase()]);
}

export function getBookImagesDir(): string {
  const dir = path.join(app.getPath("userData"), BOOK_IMAGES_REL_DIR);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export async function pickBookImage(): Promise<{
  ok: boolean;
  cancelled?: boolean;
  filePath?: string;
  error?: string;
}> {
  const owner = BrowserWindow.getFocusedWindow() ?? undefined;
  const result = owner
    ? await dialog.showOpenDialog(owner, {
        title: "Select book cover",
        properties: ["openFile"],
        filters: [{ name: "Images", extensions: ["jpg", "jpeg", "png", "webp", "gif"] }],
      })
    : await dialog.showOpenDialog({
        title: "Select book cover",
        properties: ["openFile"],
        filters: [{ name: "Images", extensions: ["jpg", "jpeg", "png", "webp", "gif"] }],
      });
  if (result.canceled || !result.filePaths[0]) {
    return { ok: false, cancelled: true };
  }
  return { ok: true, filePath: result.filePaths[0] };
}

/** Copy cover into app storage so it persists and syncs reliably. */
export function saveBookImage(
  bookId: string,
  sourcePath: string
): { ok: boolean; imagePath?: string; error?: string } {
  try {
    const resolved = path.resolve(sourcePath);
    if (!fs.existsSync(resolved)) {
      return { ok: false, error: "Image file not found on your computer." };
    }
    if (!isSupportedImageFile(resolved)) {
      return { ok: false, error: "Unsupported image format. Use JPG, PNG, WebP, or GIF." };
    }
    const ext = path.extname(resolved).toLowerCase();
    const safeId = bookId.replace(/[^a-zA-Z0-9_-]/g, "_");
    const fileName = `${safeId}${ext}`;
    const destPath = path.join(getBookImagesDir(), fileName);
    fs.copyFileSync(resolved, destPath);
    return { ok: true, imagePath: `${BOOK_IMAGES_REL_DIR}/${fileName}` };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

/** Only removes legacy copies stored inside the app folder, never your original files. */
export function removeBookImage(imagePath: string): { ok: boolean } {
  try {
    const normalized = imagePath.replace(/\\/g, "/");
    if (!normalized.startsWith(`${BOOK_IMAGES_REL_DIR}/`)) {
      return { ok: true };
    }
    const full = path.join(app.getPath("userData"), imagePath);
    if (fs.existsSync(full)) fs.unlinkSync(full);
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export function getBookImageDataUrl(imagePath: string): string | null {
  const fullPath = resolveStoredBookImagePath(imagePath);
  if (!fullPath) return null;
  try {
    const mime = mimeForExt(path.extname(fullPath));
    const buf = fs.readFileSync(fullPath);
    return `data:${mime};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

export function readImageFileDataUrl(sourcePath: string): string | null {
  try {
    const resolved = path.resolve(sourcePath);
    if (!fs.existsSync(resolved) || !isSupportedImageFile(resolved)) return null;
    const mime = mimeForExt(path.extname(resolved));
    const buf = fs.readFileSync(resolved);
    return `data:${mime};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

/** Resolve legacy app copies or absolute paths to images on the user's system. */
export function resolveStoredBookImagePath(imagePath: string): string | null {
  try {
    const normalized = imagePath.replace(/\\/g, "/");

    if (normalized.startsWith(`${BOOK_IMAGES_REL_DIR}/`)) {
      const imagesRoot = path.resolve(getBookImagesDir());
      const fullPath = path.resolve(app.getPath("userData"), normalized);
      if (!fullPath.startsWith(imagesRoot + path.sep)) return null;
      if (!fs.existsSync(fullPath) || !isSupportedImageFile(fullPath)) return null;
      return fullPath;
    }

    const fullPath = path.resolve(imagePath);
    if (!path.isAbsolute(fullPath)) return null;
    if (!fs.existsSync(fullPath) || !isSupportedImageFile(fullPath)) return null;
    return fullPath;
  } catch {
    return null;
  }
}

export function readStoredBookImage(imagePath: string): { mime: string; data: Buffer } | null {
  const fullPath = resolveStoredBookImagePath(imagePath);
  if (!fullPath) return null;
  const mime = mimeForExt(path.extname(fullPath));
  return { mime, data: fs.readFileSync(fullPath) };
}
