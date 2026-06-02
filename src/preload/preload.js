"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const api = {
    getData: () => electron_1.ipcRenderer.invoke("storage:get"),
    setData: (data) => electron_1.ipcRenderer.invoke("storage:set", data),
    resetData: () => electron_1.ipcRenderer.invoke("storage:reset"),
    exportBackup: () => electron_1.ipcRenderer.invoke("storage:export"),
    importBackup: (json) => electron_1.ipcRenderer.invoke("storage:import", json),
    getStoragePath: () => electron_1.ipcRenderer.invoke("storage:path"),
    login: (username, password) => electron_1.ipcRenderer.invoke("auth:login", username, password),
    hashPassword: (password) => electron_1.ipcRenderer.invoke("auth:hashPassword", password),
    exportReportPdf: (payload) => electron_1.ipcRenderer.invoke("report:exportPdf", payload),
    pickBookImage: () => electron_1.ipcRenderer.invoke("book:pickImage"),
    saveBookImage: (payload) => electron_1.ipcRenderer.invoke("book:saveImage", payload),
    getBookImageDataUrl: (imagePath) => electron_1.ipcRenderer.invoke("book:getImageDataUrl", imagePath),
    readBookImageFile: (sourcePath) => electron_1.ipcRenderer.invoke("book:readImageFile", sourcePath),
    removeBookImage: (imagePath) => electron_1.ipcRenderer.invoke("book:removeImage", imagePath),
};
electron_1.contextBridge.exposeInMainWorld("bookPos", api);
