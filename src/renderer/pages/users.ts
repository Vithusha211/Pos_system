import type { User, UserRole } from "../../shared/types.js";
import {
  generateId,
  getCachedData,
  saveData,
} from "../services/data-service.js";
import { roleLabel } from "../services/rbac.js";
import { getSession } from "../services/session.js";
import { notify, showConfirm } from "../utils/notify.js";

export function renderUsers(container: HTMLElement): void {
  function draw(): void {
    const data = getCachedData();
    const session = getSession();

    container.innerHTML = `
      <div class="toolbar">
        <button class="btn btn-primary" id="add-user">+ Add User</button>
      </div>
      <div class="panel">
        <table>
          <thead><tr><th>Username</th><th>Name</th><th>Role</th><th>Active</th><th></th></tr></thead>
          <tbody>
            ${data.users
              .map((u) => {
                const isSelf = session?.id === u.id;
                return `<tr>
              <td>${escapeHtml(u.username)}</td>
              <td>${escapeHtml(u.fullName)}</td>
              <td>${roleLabel(u.role)}</td>
              <td>${u.active ? '<span class="badge badge-ok">Yes</span>' : '<span class="badge badge-danger">No</span>'}</td>
              <td>
                <button class="btn btn-sm btn-secondary" data-edit-user="${u.id}">Edit</button>
                <button class="btn btn-sm btn-danger" data-del-user="${u.id}" ${isSelf ? "disabled title='You cannot delete your own account'" : ""}>Delete</button>
              </td>
            </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>
    `;

    container.querySelector("#add-user")?.addEventListener("click", () => openUserModal(null, draw));
    container.querySelectorAll("[data-edit-user]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const u = getCachedData().users.find((x) => x.id === (btn as HTMLElement).dataset.editUser);
        if (u) openUserModal(u, draw);
      });
    });
    container.querySelectorAll("[data-del-user]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = (btn as HTMLElement).dataset.delUser!;
        const user = getCachedData().users.find((x) => x.id === id);
        if (user) openDeleteConfirm(user, draw);
      });
    });
  }

  draw();
}

function openDeleteConfirm(user: User, onDone: () => void): void {
  const session = getSession();
  if (session?.id === user.id) {
    notify.warning("You cannot delete the account you are currently logged in with.");
    return;
  }

  const admins = getCachedData().users.filter((u) => u.role === "administrator");
  if (user.role === "administrator" && admins.length <= 1) {
    notify.warning("At least one administrator account must remain in the system.");
    return;
  }

  void showConfirm(
    "Delete User",
    `Are you sure you want to delete "${user.fullName}" (${user.username})? This action cannot be undone.`,
    { confirmLabel: "Delete", danger: true }
  ).then(async (confirmed) => {
    if (!confirmed) return;
    const appData = getCachedData();
    appData.users = appData.users.filter((u) => u.id !== user.id);
    await saveData(appData);
    notify.success(`User "${user.fullName}" was deleted successfully.`);
    onDone();
  });
}

function openUserModal(user: User | null, onSave: () => void): void {
  const roles: UserRole[] = ["administrator", "cashier", "manager", "inventory"];

  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.innerHTML = `
    <div class="modal">
      <h2>${user ? "Edit User" : "Add User"}</h2>
      <form id="user-form">
        <div class="form-row">
          <div class="form-group"><label>Username</label><input name="username" required ${user ? "readonly" : ""} value="${user ? escapeAttr(user.username) : ""}" /></div>
          <div class="form-group"><label>Full name</label><input name="fullName" required value="${user ? escapeAttr(user.fullName) : ""}" /></div>
        </div>
        <div class="form-group">
          <label>Role</label>
          <select name="role">
            ${roles.map((r) => `<option value="${r}" ${user?.role === r ? "selected" : ""}>${roleLabel(r)}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label>${user ? "New password (leave blank to keep)" : "Password"}</label>
          <input name="password" type="password" ${user ? "" : "required"} minlength="6" />
        </div>
        ${
          user
            ? `<div class="form-group"><label><input type="checkbox" name="active" ${user.active ? "checked" : ""} /> Active</label></div>`
            : ""
        }
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" id="cancel-user">Cancel</button>
          <button type="submit" class="btn btn-primary">Save</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(overlay);
  overlay.querySelector("#cancel-user")?.addEventListener("click", () => overlay.remove());
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) overlay.remove();
  });

  overlay.querySelector("#user-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    const appData = getCachedData();
    const username = String(fd.get("username")).trim();
    const password = String(fd.get("password"));

    if (!user && appData.users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
      notify.warning("That username already exists. Please choose a different one.");
      return;
    }

    if (user) {
      const idx = appData.users.findIndex((u) => u.id === user.id);
      if (idx < 0) return;
      appData.users[idx].fullName = String(fd.get("fullName"));
      appData.users[idx].role = fd.get("role") as UserRole;
      appData.users[idx].active = fd.has("active");
      if (password) {
        appData.users[idx].passwordHash = await window.bookPos.hashPassword(password);
      }
    } else {
      const hash = await window.bookPos.hashPassword(password);
      appData.users.push({
        id: generateId("u"),
        username,
        passwordHash: hash,
        fullName: String(fd.get("fullName")),
        role: fd.get("role") as UserRole,
        active: true,
        createdAt: new Date().toISOString(),
      });
    }
    await saveData(appData);
    overlay.remove();
    notify.success(
      user ? `User "${String(fd.get("fullName"))}" was updated successfully.` : `User "${username}" was added successfully.`
    );
    onSave();
  });
}

function escapeHtml(s: string): string {
  const d = document.createElement("div");
  d.textContent = s;
  return d.innerHTML;
}

function escapeAttr(s: string): string {
  return s.replace(/"/g, "&quot;");
}
