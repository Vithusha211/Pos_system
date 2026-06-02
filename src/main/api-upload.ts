import * as fs from "fs";
import { API_BASE_URL } from "../shared/config";
import { resolveStoredBookImagePath } from "./book-images";

const MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

export async function uploadBookCoverToApi(
  bookId: string,
  imagePath: string,
  token: string
): Promise<{ ok: boolean; imagePath?: string; error?: string }> {
  try {
    const fullPath = resolveStoredBookImagePath(imagePath);
    if (!fullPath) {
      return { ok: false, error: "Cover image file not found." };
    }
    const ext = fullPath.slice(fullPath.lastIndexOf(".")).toLowerCase();
    const mimeType = MIME[ext];
    if (!mimeType) {
      return { ok: false, error: "Unsupported image format." };
    }
    const data = fs.readFileSync(fullPath).toString("base64");
    const res = await fetch(`${API_BASE_URL}/api/books/${encodeURIComponent(bookId)}/cover`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ data, mimeType }),
    });
    const body = (await res.json()) as { ok?: boolean; imagePath?: string; error?: string };
    if (!res.ok) {
      return { ok: false, error: body.error ?? res.statusText };
    }
    return { ok: true, imagePath: body.imagePath };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}
