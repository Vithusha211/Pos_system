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
const electron_1 = require("electron");
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
const os = __importStar(require("os"));
const storage_1 = require("./storage");
const book_images_1 = require("./book-images");
electron_1.protocol.registerSchemesAsPrivileged([
    {
        scheme: "book-image",
        privileges: {
            standard: true,
            secure: true,
            supportFetchAPI: true,
            corsEnabled: true,
        },
    },
]);
let mainWindow = null;
const store = new storage_1.LocalDataStore();
function registerBookImageProtocol() {
    electron_1.protocol.handle("book-image", async (request) => {
        try {
            const relPath = decodeURIComponent(request.url.replace(/^book-image:\/\//, ""));
            const image = (0, book_images_1.readStoredBookImage)(relPath);
            if (!image) {
                return new Response(null, { status: 404 });
            }
            return new Response(new Uint8Array(image.data), {
                headers: { "Content-Type": image.mime },
            });
        }
        catch {
            return new Response(null, { status: 500 });
        }
    });
}
function createWindow() {
    mainWindow = new electron_1.BrowserWindow({
        width: 1280,
        height: 800,
        minWidth: 1024,
        minHeight: 680,
        title: "Book Management POS",
        webPreferences: {
            preload: path.join(__dirname, "../preload/preload.js"),
            contextIsolation: true,
            nodeIntegration: false,
        },
    });
    mainWindow.loadFile(path.join(__dirname, "../renderer/index.html"));
    mainWindow.on("closed", () => {
        mainWindow = null;
    });
}
electron_1.app.whenReady().then(() => {
    registerBookImageProtocol();
    store.load();
    createWindow();
    electron_1.app.on("activate", () => {
        if (electron_1.BrowserWindow.getAllWindows().length === 0)
            createWindow();
    });
});
electron_1.app.on("window-all-closed", () => {
    if (process.platform !== "darwin")
        electron_1.app.quit();
});
electron_1.ipcMain.handle("storage:get", () => store.getData());
electron_1.ipcMain.handle("storage:set", (_e, data) => {
    store.setData(data);
    return true;
});
electron_1.ipcMain.handle("storage:reset", () => store.reset());
electron_1.ipcMain.handle("storage:export", () => store.exportBackup());
electron_1.ipcMain.handle("storage:import", (_e, json) => {
    try {
        return { ok: true, data: store.importBackup(json) };
    }
    catch (err) {
        return { ok: false, error: String(err) };
    }
});
electron_1.ipcMain.handle("storage:path", () => store.getFilePath());
electron_1.ipcMain.handle("auth:login", (_e, username, password) => {
    const data = store.getData();
    const user = data.users.find((u) => u.username.toLowerCase() === username.toLowerCase() && u.active);
    if (!user || !(0, storage_1.verifyPassword)(password, user.passwordHash)) {
        return { ok: false, error: "Invalid username or password" };
    }
    const session = {
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        role: user.role,
    };
    return { ok: true, user: session };
});
electron_1.ipcMain.handle("auth:hashPassword", (_e, password) => {
    return storage_1.LocalDataStore.hashPassword(password);
});
function ensurePdfExtension(filePath) {
    return filePath.toLowerCase().endsWith(".pdf") ? filePath : `${filePath}.pdf`;
}
function resolvePdfSavePath(defaultFileName) {
    const safeName = defaultFileName.replace(/[<>:"/\\|?*]/g, "-");
    return path.join(electron_1.app.getPath("documents"), safeName);
}
async function loadHtmlForPdf(printWindow, htmlPath) {
    await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
            reject(new Error("PDF page load timed out"));
        }, 30000);
        const done = () => {
            clearTimeout(timeout);
            resolve();
        };
        const fail = (_event, errorCode, errorDescription) => {
            clearTimeout(timeout);
            reject(new Error(`Failed to load HTML for PDF (${errorCode}: ${errorDescription})`));
        };
        printWindow.webContents.once("did-finish-load", done);
        printWindow.webContents.once("did-fail-load", fail);
        printWindow.loadFile(htmlPath).catch((err) => {
            clearTimeout(timeout);
            reject(err);
        });
    });
    await new Promise((resolve) => setTimeout(resolve, 400));
}
electron_1.ipcMain.handle("report:exportPdf", async (_e, payload) => {
    const owner = electron_1.BrowserWindow.getFocusedWindow() ?? mainWindow;
    if (!owner) {
        return { ok: false, error: "No active window available" };
    }
    const defaultFileName = payload.defaultFileName ?? `book-pos-report-${Date.now()}.pdf`;
    const saveResult = await electron_1.dialog.showSaveDialog(owner, {
        title: payload.dialogTitle ?? "Export as PDF",
        defaultPath: resolvePdfSavePath(defaultFileName),
        filters: [{ name: "PDF", extensions: ["pdf"] }],
    });
    if (saveResult.canceled || !saveResult.filePath) {
        return { ok: false, cancelled: true };
    }
    const filePath = ensurePdfExtension(saveResult.filePath);
    const tempHtml = path.join(os.tmpdir(), `book-pos-pdf-${Date.now()}.html`);
    const printWindow = new electron_1.BrowserWindow({
        show: false,
        width: 400,
        height: 900,
        webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
        },
    });
    try {
        fs.writeFileSync(tempHtml, payload.html, "utf8");
        await loadHtmlForPdf(printWindow, tempHtml);
        const pdfOptions = {
            printBackground: true,
            margins: { top: 0, bottom: 0, left: 0, right: 0 },
        };
        if (typeof payload.pageSize === "string") {
            pdfOptions.pageSize = payload.pageSize;
        }
        const pdfBuffer = await printWindow.webContents.printToPDF(pdfOptions);
        if (!pdfBuffer?.length) {
            return { ok: false, error: "Generated PDF is empty" };
        }
        fs.writeFileSync(filePath, pdfBuffer);
        return { ok: true, filePath };
    }
    catch (err) {
        return { ok: false, error: String(err) };
    }
    finally {
        fs.unlink(tempHtml, () => undefined);
        if (!printWindow.isDestroyed())
            printWindow.close();
    }
});
electron_1.ipcMain.handle("book:pickImage", () => (0, book_images_1.pickBookImage)());
electron_1.ipcMain.handle("book:saveImage", (_e, payload) => (0, book_images_1.saveBookImage)(payload.bookId, payload.sourcePath));
electron_1.ipcMain.handle("book:getImageDataUrl", (_e, imagePath) => (0, book_images_1.getBookImageDataUrl)(imagePath));
electron_1.ipcMain.handle("book:readImageFile", (_e, sourcePath) => (0, book_images_1.readImageFileDataUrl)(sourcePath));
electron_1.ipcMain.handle("book:removeImage", (_e, imagePath) => (0, book_images_1.removeBookImage)(imagePath));
