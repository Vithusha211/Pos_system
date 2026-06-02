"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderUsers = renderUsers;
const data_service_js_1 = require("../services/data-service.js");
const rbac_js_1 = require("../services/rbac.js");
const session_js_1 = require("../services/session.js");
const notify_js_1 = require("../utils/notify.js");
function renderUsers(container) {
    function draw() {
        const data = (0, data_service_js_1.getCachedData)();
        const session = (0, session_js_1.getSession)();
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
              <td>${(0, rbac_js_1.roleLabel)(u.role)}</td>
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
                const u = (0, data_service_js_1.getCachedData)().users.find((x) => x.id === btn.dataset.editUser);
                if (u)
                    openUserModal(u, draw);
            });
        });
        container.querySelectorAll("[data-del-user]").forEach((btn) => {
            btn.addEventListener("click", () => {
                const id = btn.dataset.delUser;
                const user = (0, data_service_js_1.getCachedData)().users.find((x) => x.id === id);
                if (user)
                    openDeleteConfirm(user, draw);
            });
        });
    }
    draw();
}
function openDeleteConfirm(user, onDone) {
    const session = (0, session_js_1.getSession)();
    if (session?.id === user.id) {
        notify_js_1.notify.warning("You cannot delete the account you are currently logged in with.");
        return;
    }
    const admins = (0, data_service_js_1.getCachedData)().users.filter((u) => u.role === "administrator");
    if (user.role === "administrator" && admins.length <= 1) {
        notify_js_1.notify.warning("At least one administrator account must remain in the system.");
        return;
    }
    void (0, notify_js_1.showConfirm)("Delete User", `Are you sure you want to delete "${user.fullName}" (${user.username})? This action cannot be undone.`, { confirmLabel: "Delete", danger: true }).then(async (confirmed) => {
        if (!confirmed)
            return;
        const appData = (0, data_service_js_1.getCachedData)();
        appData.users = appData.users.filter((u) => u.id !== user.id);
        await (0, data_service_js_1.saveData)(appData);
        notify_js_1.notify.success(`User "${user.fullName}" was deleted successfully.`);
        onDone();
    });
}
function openUserModal(user, onSave) {
    const roles = ["administrator", "cashier", "manager", "inventory"];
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
            ${roles.map((r) => `<option value="${r}" ${user?.role === r ? "selected" : ""}>${(0, rbac_js_1.roleLabel)(r)}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label>${user ? "New password (leave blank to keep)" : "Password"}</label>
          <input name="password" type="password" ${user ? "" : "required"} minlength="6" />
        </div>
        ${user
        ? `<div class="form-group"><label><input type="checkbox" name="active" ${user.active ? "checked" : ""} /> Active</label></div>`
        : ""}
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
        if (e.target === overlay)
            overlay.remove();
    });
    overlay.querySelector("#user-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const appData = (0, data_service_js_1.getCachedData)();
        const username = String(fd.get("username")).trim();
        const password = String(fd.get("password"));
        if (!user && appData.users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
            notify_js_1.notify.warning("That username already exists. Please choose a different one.");
            return;
        }
        if (user) {
            const idx = appData.users.findIndex((u) => u.id === user.id);
            if (idx < 0)
                return;
            appData.users[idx].fullName = String(fd.get("fullName"));
            appData.users[idx].role = fd.get("role");
            appData.users[idx].active = fd.has("active");
            if (password) {
                appData.users[idx].passwordHash = await window.bookPos.hashPassword(password);
            }
        }
        else {
            const hash = await window.bookPos.hashPassword(password);
            appData.users.push({
                id: (0, data_service_js_1.generateId)("u"),
                username,
                passwordHash: hash,
                fullName: String(fd.get("fullName")),
                role: fd.get("role"),
                active: true,
                createdAt: new Date().toISOString(),
            });
        }
        await (0, data_service_js_1.saveData)(appData);
        overlay.remove();
        notify_js_1.notify.success(user ? `User "${String(fd.get("fullName"))}" was updated successfully.` : `User "${username}" was added successfully.`);
        onSave();
    });
}
function escapeHtml(s) {
    const d = document.createElement("div");
    d.textContent = s;
    return d.innerHTML;
}
function escapeAttr(s) {
    return s.replace(/"/g, "&quot;");
}
