"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bookImageUrl = bookImageUrl;
exports.getPickedImagePreview = getPickedImagePreview;
exports.clearBookImageCache = clearBookImageCache;
exports.applyBookThumbnails = applyBookThumbnails;
function bookImageUrl(imagePath) {
    const normalized = imagePath.replace(/\\/g, "/");
    return `book-image://${encodeURI(normalized)}`;
}
/** Load preview for a not-yet-saved file picked from disk. */
async function getPickedImagePreview(sourcePath) {
    return window.bookPos.readBookImageFile(sourcePath);
}
function clearBookImageCache(_imagePath) {
    // Images are loaded via book-image:// URLs; no renderer cache needed.
}
async function applyBookThumbnails(_root) {
    // Images use src="book-image://..." directly in markup.
}
