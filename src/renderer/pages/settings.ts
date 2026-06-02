import { getCachedData, saveData } from "../services/data-service.js";
import { normalizePageAccess, roleLabel } from "../services/rbac.js";
import { ALL_USER_ROLES, PAGE_ACCESS_DEFS } from "../../shared/page-access.js";
import type { UserRole } from "../../shared/types.js";
import { notify, showConfirm } from "../utils/notify.js";

export function renderSettings(container: HTMLElement): void {
  const data = getCachedData();
  const pageAccess = normalizePageAccess(data.settings.pageAccess);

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
      <h3>Page access by role</h3>
      <p class="panel-hint">Turn access ON or OFF for each page and role. Changes apply on the next navigation. Administrators always keep access to <strong>Users</strong> and <strong>Settings</strong>.</p>
      <div class="access-matrix-wrap">
        <table class="data-table access-matrix" id="access-matrix">
          <thead>
            <tr>
              <th>Page</th>
              ${ALL_USER_ROLES.map((r) => `<th>${escapeHtml(roleLabel(r))}</th>`).join("")}
            </tr>
          </thead>
          <tbody>
            ${PAGE_ACCESS_DEFS.map((page) => renderAccessRow(page.id, page.label, pageAccess)).join("")}
          </tbody>
        </table>
      </div>
      <div class="toolbar" style="margin-top:1rem">
        <button type="button" class="btn btn-secondary btn-sm" id="access-reset">Reset to defaults</button>
        <button type="button" class="btn btn-primary" id="access-save">Save access permissions</button>
      </div>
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

  wireAccessMatrix(container);
  wireAccessActions(container);

  window.bookPos.getStoragePath().then((p) => {
    const el = container.querySelector("#storage-path");
    if (el) el.textContent = `Storage file: ${p}`;
  });

  container.querySelector("#settings-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    const appData = getCachedData();
    appData.settings = {
      ...appData.settings,
      storeName: String(fd.get("storeName")),
      taxPercent: Number(fd.get("taxPercent")),
      currency: String(fd.get("currency")).toUpperCase(),
      lowStockDefault: Number(fd.get("lowStockDefault")),
      pageAccess: readPageAccessFromMatrix(container),
    };
    await saveData(appData);
    notify.success("Settings saved.");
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
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const text = await file.text();
    const result = await window.bookPos.importBackup(text);
    if (result.ok) {
      notify.success("Backup imported. Reloading...");
      location.reload();
    } else {
      notify.error(`Import failed: ${result.error}`);
    }
  });

  container.querySelector("#reset-data")?.addEventListener("click", async () => {
    if (
      !(await showConfirm(
        "Reset Data",
        "Reset all data to demo defaults? This cannot be undone.",
        { confirmLabel: "Reset", danger: true }
      ))
    )
      return;
    await window.bookPos.resetData();
    location.reload();
  });
}

function renderAccessRow(pageId: string, label: string, pageAccess: Record<string, UserRole[]>): string {
  const locked = pageId === "settings" || pageId === "users";
  const roles = pageAccess[pageId] ?? [];
  return `
    <tr data-page="${pageId}">
      <td>${escapeHtml(label)}${locked ? ' <span class="access-locked" title="Administrator always has access">🔒</span>' : ""}</td>
      ${ALL_USER_ROLES.map((role) => {
        const on = roles.includes(role);
        const disabled = locked && role === "administrator";
        return `
          <td class="access-cell">
            <label class="toggle ${disabled ? "toggle-disabled" : ""}" title="${disabled ? "Administrator always has access" : on ? "ON — click to disable" : "OFF — click to enable"}">
              <input type="checkbox" data-page="${pageId}" data-role="${role}" ${on ? "checked" : ""} ${disabled ? "disabled" : ""} />
              <span class="toggle-slider"></span>
            </label>
          </td>`;
      }).join("")}
    </tr>`;
}

function wireAccessMatrix(container: HTMLElement): void {
  container.querySelectorAll<HTMLInputElement>("#access-matrix input[type=checkbox]").forEach((input) => {
    input.addEventListener("change", () => {
      const toggle = input.closest(".toggle") as HTMLElement | null;
      if (toggle) {
        toggle.title = input.checked ? "ON — click to disable" : "OFF — click to enable";
      }
    });
  });
}

function wireAccessActions(container: HTMLElement): void {
  container.querySelector("#access-save")?.addEventListener("click", async () => {
    const appData = getCachedData();
    appData.settings.pageAccess = readPageAccessFromMatrix(container);
    await saveData(appData);
    notify.success("Page access permissions saved.");
  });

  container.querySelector("#access-reset")?.addEventListener("click", async () => {
    if (
      !(await showConfirm(
        "Reset access permissions",
        "Restore default page access for all roles?",
        { confirmLabel: "Reset" }
      ))
    )
      return;
    const appData = getCachedData();
    appData.settings.pageAccess = normalizePageAccess();
    await saveData(appData);
    renderSettings(container);
    notify.success("Access permissions reset to defaults.");
  });
}

function readPageAccessFromMatrix(container: HTMLElement): Record<string, UserRole[]> {
  const raw: Record<string, UserRole[]> = {};
  for (const { id } of PAGE_ACCESS_DEFS) {
    raw[id] = [];
  }
  container.querySelectorAll<HTMLInputElement>("#access-matrix input[type=checkbox]:checked").forEach((input) => {
    const pageId = input.dataset.page!;
    const role = input.dataset.role as UserRole;
    if (!raw[pageId]) raw[pageId] = [];
    raw[pageId].push(role);
  });
  return normalizePageAccess(raw);
}

function escapeAttr(s: string): string {
  return s.replace(/"/g, "&quot;");
}

function escapeHtml(s: string): string {
  const d = document.createElement("div");
  d.textContent = s;
  return d.innerHTML;
}
