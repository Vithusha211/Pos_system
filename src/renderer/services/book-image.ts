export function bookImageUrl(imagePath: string): string {
  const normalized = imagePath.replace(/\\/g, "/");
  return `book-image://${encodeURI(normalized)}`;
}

/** Load preview for a not-yet-saved file picked from disk. */
export async function getPickedImagePreview(sourcePath: string): Promise<string | null> {
  return window.bookPos.readBookImageFile(sourcePath);
}

export function clearBookImageCache(_imagePath?: string): void {
  // Images are loaded via book-image:// URLs; no renderer cache needed.
}

export async function applyBookThumbnails(_root: ParentNode): Promise<void> {
  // Images use src="book-image://..." directly in markup.
}
