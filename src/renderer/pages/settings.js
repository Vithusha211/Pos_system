"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderSettings = renderSettings;
const data_service_js_1 = require("../services/data-service.js");
const notify_js_1 = require("../utils/notify.js");
function renderSettings(container) {
    const data = (0, data_service_js_1.getCachedData)();
    container.innerHTML = `
    <div class="panel">
      <h3>Store Settings</h3>
      <form id="settings-form">
        <div class="form-group"><label>Store name</label><input name="storeName" value="${escapeAttr(data.settings.storeName)}" required /></div>
        <div class="form-row">
          <div class="form-group"><label>Tax %</label><input name="taxPercent" type="number" step="0.1" min="0" value="${data.settings.taxPercent}" /></div>
          <div class="form-group"><label>Currency code</label><input name="currency" value="${escapeAttr(data.settings.currency)}" maxlength="3" /></div>
        </div>
        <div class="form-group"><label>Default low-stock threshold</label><input name="lowStockDefault" type="number" min="0" value="${data.settings.lowStockDefault}" /></div>
        <button type="submit" class="btn btn-primary">Save Settings</button>
      </form>
    </div>

    <div class="panel">
      <h3>Data & Backup (local file storage)</h3>
      <p style="color:var(--muted);margin-bottom:1rem">Data is saved to a JSON file on your computer — no database connected.</p>
      <p id="storage-path" style="font-size:0.85rem;margin-bottom:1rem;word-break:break-all"></p>
      <div class="toolbar">
        <button class="btn btn-secondary" id="backup-export">Export Backup</button>
        <label class="btn btn-secondary" style="cursor:pointer">
          Import Backup
          <input type="file" id="backup-import" accept=".json" hidden />
        </label>
        <button class="btn btn-danger" id="reset-data">Reset to Demo Data</button>
      </div>
    </div>
  `;
    window.bookPos.getStoragePath().then((p) => {
        const el = container.querySelector("#storage-path");
        if (el)
            el.textContent = `Storage file: ${p}`;
    });
    container.querySelector("#settings-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const appData = (0, data_service_js_1.getCachedData)();
        appData.settings = {
            storeName: String(fd.get("storeName")),
            taxPercent: Number(fd.get("taxPercent")),
            currency: String(fd.get("currency")).toUpperCase(),
            lowStockDefault: Number(fd.get("lowStockDefault")),
        };
        await (0, data_service_js_1.saveData)(appData);
        notify_js_1.notify.success("Settings saved.");
    });
    container.querySelector("#backup-export")?.addEventListener("click", async () => {
        const json = await window.bookPos.exportBackup();
        const blob = new Blob([json], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `book-pos-backup-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
    });
    container.querySelector("#backup-import")?.addEventListener("change", async (e) => {
        const file = e.target.files?.[0];
        if (!file)
            return;
        const text = await file.text();
        const result = await window.bookPos.importBackup(text);
        if (result.ok) {
            notify_js_1.notify.success("Backup imported. Reloading...");
            location.reload();
        }
        else {
            notify_js_1.notify.error(`Import failed: ${result.error}`);
        }
    });
    container.querySelector("#reset-data")?.addEventListener("click", async () => {
        if (!(await (0, notify_js_1.showConfirm)("Reset Data", "Reset all data to demo defaults? This cannot be undone.", { confirmLabel: "Reset", danger: true })))
            return;
        await window.bookPos.resetData();
        location.reload();
    });
}
function escapeAttr(s) {
    return s.replace(/"/g, "&quot;");
}
