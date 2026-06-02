"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderSuppliers = renderSuppliers;
const data_service_js_1 = require("../services/data-service.js");
const notify_js_1 = require("../utils/notify.js");
function renderSuppliers(container) {
    function draw() {
        const data = (0, data_service_js_1.getCachedData)();
        container.innerHTML = `
      <div class="toolbar">
        <button class="btn btn-primary" id="add-supplier">+ Add Supplier</button>
        <button class="btn btn-secondary" id="add-order">+ New Order</button>
      </div>
      <div class="panel">
        <h3>Suppliers</h3>
        <table>
          <thead><tr><th>Name</th><th>Contact</th><th>Email</th><th>Phone</th><th>PIN/Postal</th><th></th></tr></thead>
          <tbody>
            ${data.suppliers
            .map((s) => `<tr>
              <td>${escapeHtml(s.name)}</td>
              <td>${escapeHtml(s.contactPerson)}</td>
              <td>${escapeHtml(s.email)}</td>
              <td>${escapeHtml(s.phone)}</td>
              <td>${escapeHtml(s.postalCode ?? "")}</td>
              <td>
                <button class="btn btn-sm btn-secondary" data-edit-sup="${s.id}">Edit</button>
                <button class="btn btn-sm btn-danger" data-del-sup="${s.id}">Delete</button>
              </td>
            </tr>`)
            .join("")}
          </tbody>
        </table>
      </div>
      <div class="panel">
        <h3>Supplier Orders</h3>
        <table>
          <thead><tr><th>Supplier</th><th>Book</th><th>Qty</th><th>Status</th><th>Order Date</th><th>Delivery</th><th></th></tr></thead>
          <tbody>
            ${data.supplierOrders
            .map((o) => {
            const sup = data.suppliers.find((s) => s.id === o.supplierId);
            const book = data.books.find((b) => b.id === o.bookId);
            return `<tr>
                  <td>${escapeHtml(sup?.name ?? "—")}</td>
                  <td>${escapeHtml(book?.title ?? "—")}</td>
                  <td>${o.quantity}</td>
                  <td><span class="badge ${o.status === "pending" ? "badge-low" : o.status === "delivered" ? "badge-ok" : "badge-danger"}">${o.status}</span></td>
                  <td>${(0, data_service_js_1.formatDate)(o.orderDate)}</td>
                  <td>${o.deliveryDate ? (0, data_service_js_1.formatDate)(o.deliveryDate) : "—"}</td>
                  <td>
                    ${o.status === "pending" ? `<button class="btn btn-sm btn-primary" data-deliver="${o.id}">Mark delivered</button>` : ""}
                  </td>
                </tr>`;
        })
            .join("") || '<tr><td colspan="7" class="empty-state">No orders yet</td></tr>'}
          </tbody>
        </table>
      </div>
    `;
        container.querySelector("#add-supplier")?.addEventListener("click", () => openSupplierModal(null, draw));
        container.querySelector("#add-order")?.addEventListener("click", () => openOrderModal(draw));
        container.querySelectorAll("[data-edit-sup]").forEach((btn) => {
            btn.addEventListener("click", () => {
                const s = (0, data_service_js_1.getCachedData)().suppliers.find((x) => x.id === btn.dataset.editSup);
                if (s)
                    openSupplierModal(s, draw);
            });
        });
        container.querySelectorAll("[data-del-sup]").forEach((btn) => {
            btn.addEventListener("click", async () => {
                if (!(await (0, notify_js_1.showConfirm)("Delete Supplier", "Delete supplier?", {
                    confirmLabel: "Delete",
                    danger: true,
                })))
                    return;
                const appData = (0, data_service_js_1.getCachedData)();
                const id = btn.dataset.delSup;
                appData.suppliers = appData.suppliers.filter((s) => s.id !== id);
                await (0, data_service_js_1.saveData)(appData);
                draw();
            });
        });
        container.querySelectorAll("[data-deliver]").forEach((btn) => {
            btn.addEventListener("click", async () => {
                const appData = (0, data_service_js_1.getCachedData)();
                const order = appData.supplierOrders.find((o) => o.id === btn.dataset.deliver);
                if (!order)
                    return;
                order.status = "delivered";
                order.deliveryDate = new Date().toISOString();
                const book = appData.books.find((b) => b.id === order.bookId);
                if (book) {
                    book.quantity += order.quantity;
                    book.updatedAt = order.deliveryDate;
                }
                await (0, data_service_js_1.saveData)(appData);
                draw();
            });
        });
    }
    draw();
}
function openSupplierModal(supplier, onSave) {
    const s = supplier ?? {
        id: "",
        name: "",
        contactPerson: "",
        email: "",
        phone: "",
        postalCode: "",
        address: "",
        createdAt: "",
    };
    const overlay = document.createElement("div");
    overlay.className = "modal-overlay";
    overlay.innerHTML = `
    <div class="modal">
      <h2>${supplier ? "Edit Supplier" : "Add Supplier"}</h2>
      <form id="sup-form">
        <div class="form-group"><label>Name</label><input name="name" required value="${escapeAttr(s.name)}" /></div>
        <div class="form-group"><label>Contact person</label><input name="contactPerson" value="${escapeAttr(s.contactPerson)}" /></div>
        <div class="form-row">
          <div class="form-group"><label>Email</label><input name="email" type="email" value="${escapeAttr(s.email)}" /></div>
          <div class="form-group"><label>Phone</label><input name="phone" placeholder="+14155552671" value="${escapeAttr(s.phone)}" /></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label>PIN / Postal code</label><input name="postalCode" placeholder="560001 / SW1A 1AA" value="${escapeAttr(s.postalCode ?? "")}" /></div>
          <div class="form-group"></div>
        </div>
        <div class="form-group"><label>Address</label><textarea name="address">${escapeHtml(s.address)}</textarea></div>
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" id="cancel-sup">Cancel</button>
          <button type="submit" class="btn btn-primary">Save</button>
        </div>
      </form>
    </div>
  `;
    document.body.appendChild(overlay);
    overlay.querySelector("#cancel-sup")?.addEventListener("click", () => overlay.remove());
    overlay.querySelector("#sup-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const appData = (0, data_service_js_1.getCachedData)();
        const phone = normalizePhone(String(fd.get("phone")));
        const postalCode = String(fd.get("postalCode")).trim();
        if (phone && !isValidInternationalPhone(phone)) {
            notify_js_1.notify.warning("Enter a valid international mobile number, e.g. +14155552671");
            return;
        }
        if (postalCode && !isValidPostalCode(postalCode)) {
            notify_js_1.notify.warning("Enter a valid PIN/Postal code.");
            return;
        }
        const entry = {
            id: supplier?.id ?? (0, data_service_js_1.generateId)("s"),
            name: String(fd.get("name")),
            contactPerson: String(fd.get("contactPerson")),
            email: String(fd.get("email")),
            phone,
            postalCode,
            address: String(fd.get("address")),
            createdAt: supplier?.createdAt ?? new Date().toISOString(),
        };
        if (supplier) {
            const idx = appData.suppliers.findIndex((x) => x.id === supplier.id);
            if (idx >= 0)
                appData.suppliers[idx] = entry;
        }
        else {
            appData.suppliers.push(entry);
        }
        await (0, data_service_js_1.saveData)(appData);
        overlay.remove();
        onSave();
    });
}
function openOrderModal(onSave) {
    const data = (0, data_service_js_1.getCachedData)();
    if (data.suppliers.length === 0 || data.books.length === 0) {
        notify_js_1.notify.warning("Add suppliers and books first.");
        return;
    }
    const overlay = document.createElement("div");
    overlay.className = "modal-overlay";
    overlay.innerHTML = `
    <div class="modal">
      <h2>New Supplier Order</h2>
      <form id="order-form">
        <div class="form-group">
          <label>Supplier</label>
          <select name="supplierId" required>
            ${data.suppliers.map((s) => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label>Book</label>
          <select name="bookId" required>
            ${data.books.map((b) => `<option value="${b.id}">${escapeHtml(b.title)}</option>`).join("")}
          </select>
        </div>
        <div class="form-group"><label>Quantity</label><input name="quantity" type="number" min="1" value="10" required /></div>
        <div class="form-group"><label>Notes</label><textarea name="notes"></textarea></div>
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" id="cancel-order">Cancel</button>
          <button type="submit" class="btn btn-primary">Place Order</button>
        </div>
      </form>
    </div>
  `;
    document.body.appendChild(overlay);
    overlay.querySelector("#cancel-order")?.addEventListener("click", () => overlay.remove());
    overlay.querySelector("#order-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const appData = (0, data_service_js_1.getCachedData)();
        const order = {
            id: (0, data_service_js_1.generateId)("o"),
            supplierId: String(fd.get("supplierId")),
            bookId: String(fd.get("bookId")),
            quantity: Number(fd.get("quantity")),
            status: "pending",
            orderDate: new Date().toISOString(),
            notes: String(fd.get("notes")),
        };
        appData.supplierOrders.push(order);
        await (0, data_service_js_1.saveData)(appData);
        overlay.remove();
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
function normalizePhone(raw) {
    return raw.trim().replace(/[\s()-]/g, "");
}
function isValidInternationalPhone(phone) {
    return /^\+?[1-9]\d{6,14}$/.test(phone);
}
function isValidPostalCode(postalCode) {
    return /^[A-Za-z0-9][A-Za-z0-9 -]{1,11}$/.test(postalCode.trim());
}
