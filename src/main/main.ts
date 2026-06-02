import { app, BrowserWindow, ipcMain, dialog, protocol } from "electron";
import * as path from "path";
import * as fs from "fs";
import * as os from "os";import { LocalDataStore, verifyPassword } from "./storage";
import {
  getBookImageDataUrl,
  pickBookImage,
  readImageFileDataUrl,
  readStoredBookImage,
  removeBookImage,
  saveBookImage,
} from "./book-images";
import type { AppData, SessionUser } from "../shared/types";
import { uploadBookCoverToApi } from "./api-upload";

protocol.registerSchemesAsPrivileged([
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

let mainWindow: BrowserWindow | null = null;
const store = new LocalDataStore();

function registerBookImageProtocol(): void {
  protocol.handle("book-image", async (request) => {
    try {
      const relPath = decodeURIComponent(request.url.replace(/^book-image:\/\//, ""));
      const image = readStoredBookImage(relPath);
      if (!image) {
        return new Response(null, { status: 404 });
      }
      return new Response(new Uint8Array(image.data), {
        headers: { "Content-Type": image.mime },
      });
    } catch {
      return new Response(null, { status: 500 });
    }
  });
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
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

app.whenReady().then(() => {
  registerBookImageProtocol();
  store.load();
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

ipcMain.handle("storage:get", () => store.getData());

ipcMain.handle("storage:set", (_e, data: AppData) => {
  store.setData(data);
  return true;
});

ipcMain.handle("storage:reset", () => store.reset());

ipcMain.handle("storage:export", () => store.exportBackup());

ipcMain.handle("storage:import", (_e, json: string) => {
  try {
    return { ok: true, data: store.importBackup(json) };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
});

ipcMain.handle("storage:path", () => store.getFilePath());

ipcMain.handle("auth:login", (_e, username: string, password: string) => {
  const data = store.getData();
  const user = data.users.find(
    (u) => u.username.toLowerCase() === username.toLowerCase() && u.active
  );
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return { ok: false, error: "Invalid username or password" };
  }
  const session: SessionUser = {
    id: user.id,
    username: user.username,
    fullName: user.fullName,
    role: user.role,
  };
  return { ok: true, user: session };
});

ipcMain.handle("auth:hashPassword", (_e, password: string) => {
  return LocalDataStore.hashPassword(password);
});

function ensurePdfExtension(filePath: string): string {
  return filePath.toLowerCase().endsWith(".pdf") ? filePath : `${filePath}.pdf`;
}

function resolvePdfSavePath(defaultFileName: string): string {
  const safeName = defaultFileName.replace(/[<>:"/\\|?*]/g, "-");
  return path.join(app.getPath("documents"), safeName);
}

async function loadHtmlForPdf(printWindow: BrowserWindow, htmlPath: string): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error("PDF page load timed out"));
    }, 30000);

    const done = (): void => {
      clearTimeout(timeout);
      resolve();
    };
    const fail = (_event: Electron.Event, errorCode: number, errorDescription: string): void => {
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

ipcMain.handle(
  "report:exportPdf",
  async (
    _e,
    payload: {
      html: string;
      defaultFileName?: string;
      dialogTitle?: string;
      pageSize?: "A4" | "Letter" | "Legal" | "Tabloid" | { width: number; height: number };
    }
  ) => {
    const owner = BrowserWindow.getFocusedWindow() ?? mainWindow;
    if (!owner) {
      return { ok: false, error: "No active window available" };
    }

    const defaultFileName = payload.defaultFileName ?? `book-pos-report-${Date.now()}.pdf`;
    const saveResult = await dialog.showSaveDialog(owner, {
      title: payload.dialogTitle ?? "Export as PDF",
      defaultPath: resolvePdfSavePath(defaultFileName),
      filters: [{ name: "PDF", extensions: ["pdf"] }],
    });

    if (saveResult.canceled || !saveResult.filePath) {
      return { ok: false, cancelled: true };
    }

    const filePath = ensurePdfExtension(saveResult.filePath);
    const tempHtml = path.join(os.tmpdir(), `book-pos-pdf-${Date.now()}.html`);

    const printWindow = new BrowserWindow({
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

      const pdfOptions: Electron.PrintToPDFOptions = {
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
    } catch (err) {
      return { ok: false, error: String(err) };
    } finally {
      fs.unlink(tempHtml, () => undefined);
      if (!printWindow.isDestroyed()) printWindow.close();
    }
  }
);
ipcMain.handle("book:pickImage", () => pickBookImage());

ipcMain.handle(
  "book:saveImage",
  (_e, payload: { bookId: string; sourcePath: string }) => saveBookImage(payload.bookId, payload.sourcePath)
);

ipcMain.handle("book:getImageDataUrl", (_e, imagePath: string) => getBookImageDataUrl(imagePath));

ipcMain.handle("book:readImageFile", (_e, sourcePath: string) => readImageFileDataUrl(sourcePath));

ipcMain.handle("book:removeImage", (_e, imagePath: string) => removeBookImage(imagePath));

ipcMain.handle(
  "api:uploadBookCover",
  (_e, payload: { bookId: string; imagePath: string; token: string }) =>
    uploadBookCoverToApi(payload.bookId, payload.imagePath, payload.token)
);
