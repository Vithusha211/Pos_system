"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderCustomers = renderCustomers;
const invoice_js_1 = require("../utils/invoice.js");
const data_service_js_1 = require("../services/data-service.js");
const notify_js_1 = require("../utils/notify.js");
function renderCustomers(container) {
    let search = "";
    function draw() {
        const data = (0, data_service_js_1.getCachedData)();
        const customers = data.customers ?? [];
        const filtered = customers.filter((c) => !search ||
            c.name.toLowerCase().includes(search) ||
            c.email.toLowerCase().includes(search) ||
            c.phone.includes(search) ||
            (c.postalCode ?? "").toLowerCase().includes(search));
        container.innerHTML = `
      <div class="toolbar">
        <input class="search" id="cust-search" placeholder="Search customers..." value="${escapeAttr(search)}" />
        <button class="btn btn-primary" id="add-cust">+ Add Customer</button>
      </div>
      <div class="panel">
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>PIN/Postal</th><th>Loyalty Pts</th><th>Purchases</th><th></th></tr></thead>
          <tbody>
            ${filtered
            .map((c) => {
            const purchases = data.sales.filter((s) => s.customerId === c.id && s.status === "completed");
            const spent = purchases.reduce((sum, s) => sum + s.total, 0);
            return `<tr>
                  <td>${escapeHtml(c.name)}</td>
                  <td>${escapeHtml(c.email)}</td>
                  <td>${escapeHtml(c.phone)}</td>
                  <td>${escapeHtml(c.postalCode ?? "")}</td>
                  <td>${c.loyaltyPoints}</td>
                  <td>${purchases.length} (${(0, data_service_js_1.formatCurrency)(spent, data.settings.currency)})</td>
                  <td>
                    <button class="btn btn-sm btn-secondary" data-history="${c.id}">History</button>
                    <button class="btn btn-sm btn-secondary" data-edit="${c.id}">Edit</button>
                    <button class="btn btn-sm btn-danger" data-del="${c.id}">Delete</button>
                  </td>
                </tr>`;
        })
            .join("")}
          </tbody>
        </table>
      </div>
    `;
        container.querySelector("#cust-search")?.addEventListener("input", (e) => {
            search = e.target.value.toLowerCase();
            draw();
        });
        container.querySelector("#add-cust")?.addEventListener("click", () => openModal(null, draw));
        container.querySelectorAll("[data-edit]").forEach((btn) => {
            btn.addEventListener("click", () => {
                const c = (0, data_service_js_1.getCachedData)().customers.find((x) => x.id === btn.dataset.edit);
                if (c)
                    openModal(c, draw);
            });
        });
        container.querySelectorAll("[data-del]").forEach((btn) => {
            btn.addEventListener("click", async () => {
                if (!(await (0, notify_js_1.showConfirm)("Delete Customer", "Delete customer?", {
                    confirmLabel: "Delete",
                    danger: true,
                })))
                    return;
                const appData = (0, data_service_js_1.getCachedData)();
                appData.customers = appData.customers.filter((c) => c.id !== btn.dataset.del);
                await (0, data_service_js_1.saveData)(appData);
                draw();
            });
        });
        container.querySelectorAll("[data-history]").forEach((btn) => {
            btn.addEventListener("click", () => showHistory(btn.dataset.history));
        });
    }
    draw();
}
function showHistory(customerId) {
    const data = (0, data_service_js_1.getCachedData)();
    const customer = data.customers.find((c) => c.id === customerId);
    const sales = data.sales.filter((s) => s.customerId === customerId);
    const overlay = document.createElement("div");
    overlay.className = "modal-overlay";
    overlay.innerHTML = `
    <div class="modal" style="max-width:640px">
      <h2>Purchase History — ${escapeHtml(customer?.name ?? "")}</h2>
      ${sales.length === 0
        ? '<p class="empty-state">No purchases yet.</p>'
        : `<table><thead><tr><th>Invoice</th><th>Total</th><th>Date</th><th>Status</th><th>Bill</th></tr></thead><tbody>
        ${sales
            .map((s) => `<tr>
                <td>${escapeHtml(s.invoiceNumber)}</td>
                <td>${(0, data_service_js_1.formatCurrency)(s.total, data.settings.currency)}</td>
                <td>${(0, data_service_js_1.formatDate)(s.createdAt)}</td>
                <td>${s.status}</td>
                <td>
                  <div class="table-actions">
                    <button class="btn btn-sm btn-secondary" data-bill-print="${s.id}">Print</button>
                    <button class="btn btn-sm btn-secondary" data-bill-pdf="${s.id}">PDF</button>
                  </div>
                </td>
              </tr>`)
            .join("")}
      </tbody></table>`}
      <div class="modal-actions"><button class="btn btn-secondary" id="close-hist">Close</button></div>
    </div>
  `;
    document.body.appendChild(overlay);
    overlay.querySelector("#close-hist")?.addEventListener("click", () => overlay.remove());
    overlay.addEventListener("click", (e) => {
        if (e.target === overlay)
            overlay.remove();
    });
    overlay.querySelectorAll("[data-bill-print]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const sale = data.sales.find((s) => s.id === btn.dataset.billPrint);
            if (sale)
                (0, invoice_js_1.printInvoice)((0, invoice_js_1.saleToInvoiceDetails)(sale, data));
        });
    });
    overlay.querySelectorAll("[data-bill-pdf]").forEach((btn) => {
        btn.addEventListener("click", async () => {
            const sale = data.sales.find((s) => s.id === btn.dataset.billPdf);
            if (!sale)
                return;
            const result = await (0, invoice_js_1.downloadInvoicePdf)((0, invoice_js_1.saleToInvoiceDetails)(sale, data));
            if (!result.ok && !result.cancelled) {
                notify_js_1.notify.error(`PDF download failed: ${result.error ?? "Unknown error"}`);
            }
            else if (result.ok) {
                notify_js_1.notify.success(`Receipt saved as PDF.\n${result.filePath ?? ""}`);
            }
        });
    });
}
function openModal(customer, onSave) {
    const c = customer ?? {
        id: "",
        name: "",
        email: "",
        phone: "",
        postalCode: "",
        address: "",
        loyaltyPoints: 0,
        createdAt: "",
    };
    const overlay = document.createElement("div");
    overlay.className = "modal-overlay";
    overlay.innerHTML = `
    <div class="modal">
      <h2>${customer ? "Edit Customer" : "Add Customer"}</h2>
      <form id="cust-form" novalidate>
        <div class="form-group"><label>Name</label><input name="name" required value="${escapeAttr(c.name)}" /></div>
        <div class="form-row">
          <div class="form-group"><label>Email (optional)</label><input name="email" type="text" inputmode="email" autocomplete="email" value="${escapeAttr(c.email)}" /></div>
          <div class="form-group"><label>Phone (optional)</label><input name="phone" placeholder="077 123 4567 or +14155552671" value="${escapeAttr(c.phone)}" /></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label>PIN / Postal code (optional)</label><input name="postalCode" placeholder="110001 / SW1A 1AA" value="${escapeAttr(c.postalCode ?? "")}" /></div>
          <div class="form-group"></div>
        </div>
        <div class="form-group"><label>Address (optional)</label><textarea name="address">${escapeHtml(c.address)}</textarea></div>
        ${customer
        ? `<div class="form-group"><label>Loyalty points</label><input name="loyaltyPoints" type="number" min="0" value="${c.loyaltyPoints}" /></div>`
        : ""}
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" id="cancel-cust">Cancel</button>
          <button type="submit" class="btn btn-primary">Save</button>
        </div>
      </form>
    </div>
  `;
    document.body.appendChild(overlay);
    const modal = overlay.querySelector(".modal");
    modal?.addEventListener("click", (e) => e.stopPropagation());
    overlay.querySelector("#cancel-cust")?.addEventListener("click", () => overlay.remove());
    overlay.addEventListener("click", (e) => {
        if (e.target === overlay)
            overlay.remove();
    });
    overlay.querySelector("#cust-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const name = String(fd.get("name")).trim();
        if (!name) {
            notify_js_1.notify.warning("Customer name is required.");
            return;
        }
        const email = String(fd.get("email")).trim();
        const phone = normalizePhone(String(fd.get("phone")));
        const postalCode = String(fd.get("postalCode")).trim();
        if (email && !isValidEmail(email)) {
            notify_js_1.notify.warning("Enter a valid email address, or leave email blank.");
            return;
        }
        if (phone && !isValidPhone(phone)) {
            notify_js_1.notify.warning("Enter a valid phone number (7–15 digits), or leave phone blank.");
            return;
        }
        if (postalCode && !isValidPostalCode(postalCode)) {
            notify_js_1.notify.warning("Enter a valid PIN/Postal code (2–12 characters), or leave blank.");
            return;
        }
        const appData = (0, data_service_js_1.getCachedData)();
        const entry = {
            id: customer?.id ?? (0, data_service_js_1.generateId)("c"),
            name,
            email,
            phone,
            postalCode,
            address: String(fd.get("address")).trim(),
            loyaltyPoints: customer ? Number(fd.get("loyaltyPoints")) : 0,
            createdAt: customer?.createdAt ?? new Date().toISOString(),
        };
        if (customer) {
            const idx = appData.customers.findIndex((x) => x.id === customer.id);
            if (idx >= 0)
                appData.customers[idx] = entry;
        }
        else {
            appData.customers.push(entry);
        }
        try {
            await (0, data_service_js_1.saveData)(appData);
            overlay.remove();
            onSave();
        }
        catch (err) {
            notify_js_1.notify.error(`Could not save customer: ${String(err)}`);
        }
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
function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
function isValidPhone(phone) {
    const digits = phone.replace(/\D/g, "");
    return digits.length >= 7 && digits.length <= 15;
}
function isValidPostalCode(postalCode) {
    const trimmed = postalCode.trim();
    return trimmed.length >= 2 && trimmed.length <= 12;
}
