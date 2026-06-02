"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.BOOK_IMAGES_REL_DIR = void 0;
exports.getBookImagesDir = getBookImagesDir;
exports.pickBookImage = pickBookImage;
exports.saveBookImage = saveBookImage;
exports.removeBookImage = removeBookImage;
exports.getBookImageDataUrl = getBookImageDataUrl;
exports.readImageFileDataUrl = readImageFileDataUrl;
exports.resolveStoredBookImagePath = resolveStoredBookImagePath;
exports.readStoredBookImage = readStoredBookImage;
const electron_1 = require("electron");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
exports.BOOK_IMAGES_REL_DIR = "book-images";
const MIME = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".gif": "image/gif",
};
function mimeForExt(ext) {
    return MIME[ext.toLowerCase()] ?? "application/octet-stream";
}
function isSupportedImageFile(filePath) {
    return Boolean(MIME[path.extname(filePath).toLowerCase()]);
}
function getBookImagesDir() {
    const dir = path.join(electron_1.app.getPath("userData"), exports.BOOK_IMAGES_REL_DIR);
    fs.mkdirSync(dir, { recursive: true });
    return dir;
}
async function pickBookImage() {
    const owner = electron_1.BrowserWindow.getFocusedWindow() ?? undefined;
    const result = owner
        ? await electron_1.dialog.showOpenDialog(owner, {
            title: "Select book cover",
            properties: ["openFile"],
            filters: [{ name: "Images", extensions: ["jpg", "jpeg", "png", "webp", "gif"] }],
        })
        : await electron_1.dialog.showOpenDialog({
            title: "Select book cover",
            properties: ["openFile"],
            filters: [{ name: "Images", extensions: ["jpg", "jpeg", "png", "webp", "gif"] }],
        });
    if (result.canceled || !result.filePaths[0]) {
        return { ok: false, cancelled: true };
    }
    return { ok: true, filePath: result.filePaths[0] };
}
/** Store reference to the image at its original location on disk (no copy). */
function saveBookImage(_bookId, sourcePath) {
    try {
        const resolved = path.resolve(sourcePath);
        if (!fs.existsSync(resolved)) {
            return { ok: false, error: "Image file not found on your computer." };
        }
        if (!isSupportedImageFile(resolved)) {
            return { ok: false, error: "Unsupported image format. Use JPG, PNG, WebP, or GIF." };
        }
        return { ok: true, imagePath: resolved };
    }
    catch (err) {
        return { ok: false, error: String(err) };
    }
}
/** Only removes legacy copies stored inside the app folder, never your original files. */
function removeBookImage(imagePath) {
    try {
        const normalized = imagePath.replace(/\\/g, "/");
        if (!normalized.startsWith(`${exports.BOOK_IMAGES_REL_DIR}/`)) {
            return { ok: true };
        }
        const full = path.join(electron_1.app.getPath("userData"), imagePath);
        if (fs.existsSync(full))
            fs.unlinkSync(full);
        return { ok: true };
    }
    catch {
        return { ok: false };
    }
}
function getBookImageDataUrl(imagePath) {
    const fullPath = resolveStoredBookImagePath(imagePath);
    if (!fullPath)
        return null;
    try {
        const mime = mimeForExt(path.extname(fullPath));
        const buf = fs.readFileSync(fullPath);
        return `data:${mime};base64,${buf.toString("base64")}`;
    }
    catch {
        return null;
    }
}
function readImageFileDataUrl(sourcePath) {
    try {
        const resolved = path.resolve(sourcePath);
        if (!fs.existsSync(resolved) || !isSupportedImageFile(resolved))
            return null;
        const mime = mimeForExt(path.extname(resolved));
        const buf = fs.readFileSync(resolved);
        return `data:${mime};base64,${buf.toString("base64")}`;
    }
    catch {
        return null;
    }
}
/** Resolve legacy app copies or absolute paths to images on the user's system. */
function resolveStoredBookImagePath(imagePath) {
    try {
        const normalized = imagePath.replace(/\\/g, "/");
        if (normalized.startsWith(`${exports.BOOK_IMAGES_REL_DIR}/`)) {
            const imagesRoot = path.resolve(getBookImagesDir());
            const fullPath = path.resolve(electron_1.app.getPath("userData"), normalized);
            if (!fullPath.startsWith(imagesRoot + path.sep))
                return null;
            if (!fs.existsSync(fullPath) || !isSupportedImageFile(fullPath))
                return null;
            return fullPath;
        }
        const fullPath = path.resolve(imagePath);
        if (!path.isAbsolute(fullPath))
            return null;
        if (!fs.existsSync(fullPath) || !isSupportedImageFile(fullPath))
            return null;
        return fullPath;
    }
    catch {
        return null;
    }
}
function readStoredBookImage(imagePath) {
    const fullPath = resolveStoredBookImagePath(imagePath);
    if (!fullPath)
        return null;
    const mime = mimeForExt(path.extname(fullPath));
    return { mime, data: fs.readFileSync(fullPath) };
}
