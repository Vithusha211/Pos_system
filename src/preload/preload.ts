import { contextBridge, ipcRenderer } from "electron";
import type { AppData, SessionUser } from "../shared/types";

export interface BookPosAPI {
  getData: () => Promise<AppData>;
  setData: (data: AppData) => Promise<boolean>;
  resetData: () => Promise<AppData>;
  exportBackup: () => Promise<string>;
  importBackup: (json: string) => Promise<{ ok: boolean; data?: AppData; error?: string }>;
  getStoragePath: () => Promise<string>;
  login: (username: string, password: string) => Promise<{
    ok: boolean;
    user?: SessionUser;
    error?: string;
  }>;
  hashPassword: (password: string) => Promise<string>;
  exportReportPdf: (payload: {
    html: string;
    defaultFileName?: string;
    dialogTitle?: string;
    pageSize?: "A4" | "Letter" | "Legal" | "Tabloid" | { width: number; height: number };
  }) => Promise<{ ok: boolean; cancelled?: boolean; filePath?: string; error?: string }>;
  pickBookImage: () => Promise<{ ok: boolean; cancelled?: boolean; filePath?: string; error?: string }>;
  saveBookImage: (payload: {
    bookId: string;
    sourcePath: string;
  }) => Promise<{ ok: boolean; imagePath?: string; error?: string }>;
  getBookImageDataUrl: (imagePath: string) => Promise<string | null>;
  readBookImageFile: (sourcePath: string) => Promise<string | null>;
  removeBookImage: (imagePath: string) => Promise<{ ok: boolean }>;
  uploadBookCover: (payload: {
    bookId: string;
    imagePath: string;
    token: string;
  }) => Promise<{ ok: boolean; imagePath?: string; error?: string }>;
}

const api: BookPosAPI = {
  getData: () => ipcRenderer.invoke("storage:get"),
  setData: (data) => ipcRenderer.invoke("storage:set", data),
  resetData: () => ipcRenderer.invoke("storage:reset"),
  exportBackup: () => ipcRenderer.invoke("storage:export"),
  importBackup: (json) => ipcRenderer.invoke("storage:import", json),
  getStoragePath: () => ipcRenderer.invoke("storage:path"),
  login: (username, password) => ipcRenderer.invoke("auth:login", username, password),
  hashPassword: (password) => ipcRenderer.invoke("auth:hashPassword", password),
  exportReportPdf: (payload) => ipcRenderer.invoke("report:exportPdf", payload),
  pickBookImage: () => ipcRenderer.invoke("book:pickImage"),
  saveBookImage: (payload) => ipcRenderer.invoke("book:saveImage", payload),
  getBookImageDataUrl: (imagePath) => ipcRenderer.invoke("book:getImageDataUrl", imagePath),
  readBookImageFile: (sourcePath) => ipcRenderer.invoke("book:readImageFile", sourcePath),
  removeBookImage: (imagePath) => ipcRenderer.invoke("book:removeImage", imagePath),
  uploadBookCover: (payload) => ipcRenderer.invoke("api:uploadBookCover", payload),
};

contextBridge.exposeInMainWorld("bookPos", api);
