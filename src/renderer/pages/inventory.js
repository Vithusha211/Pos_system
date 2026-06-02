"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderInventory = renderInventory;
const data_service_js_1 = require("../services/data-service.js");
const notify_js_1 = require("../utils/notify.js");
function renderInventory(container) {
    function draw() {
        const data = (0, data_service_js_1.getCachedData)();
        const lowStock = data.books.filter((b) => b.quantity <= b.lowStockThreshold);
        container.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card"><div class="label">Total SKUs</div><div class="value">${data.books.length}</div></div>
        <div class="stat-card warning"><div class="label">Low Stock</div><div class="value">${lowStock.length}</div></div>
      </div>
      <div class="panel">
        <h3>Restock / Adjust Quantity</h3>
        <form id="restock-form" class="form-row" style="align-items:end">
          <div class="form-group">
            <label>Book</label>
            <select name="bookId" required>
              ${data.books.map((b) => `<option value="${b.id}">${escapeHtml(b.title)} (${b.quantity} in stock)</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label>Add quantity</label>
            <input name="addQty" type="number" min="1" value="10" required />
          </div>
          <button type="submit" class="btn btn-primary">Restock</button>
        </form>
      </div>
      <div class="panel">
        <h3>Stock Levels (real-time)</h3>
        <table>
          <thead><tr><th>Book</th><th>ISBN</th><th>Price</th><th>Quantity</th><th>Status</th><th>Adjust</th></tr></thead>
          <tbody>
            ${data.books
            .map((b) => {
            const low = b.quantity <= b.lowStockThreshold;
            return `<tr>
                  <td>${escapeHtml(b.title)}</td>
                  <td>${escapeHtml(b.isbn)}</td>
                  <td>${(0, data_service_js_1.formatCurrency)(b.price, data.settings.currency)}</td>
                  <td>${b.quantity}</td>
                  <td>${low ? '<span class="badge badge-low">Low</span>' : '<span class="badge badge-ok">OK</span>'}</td>
                  <td>
                    <button class="btn btn-sm btn-secondary" data-set="${b.id}">Set qty</button>
                  </td>
                </tr>`;
        })
            .join("")}
          </tbody>
        </table>
      </div>
    `;
        container.querySelector("#restock-form")?.addEventListener("submit", async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            const bookId = String(fd.get("bookId"));
            const addQty = Number(fd.get("addQty"));
            const appData = (0, data_service_js_1.getCachedData)();
            const book = appData.books.find((b) => b.id === bookId);
            if (!book)
                return;
            book.quantity += addQty;
            book.updatedAt = new Date().toISOString();
            await (0, data_service_js_1.saveData)(appData);
            draw();
        });
        container.querySelectorAll("[data-set]").forEach((btn) => {
            btn.addEventListener("click", async () => {
                const id = btn.dataset.set;
                const appData = (0, data_service_js_1.getCachedData)();
                const book = appData.books.find((b) => b.id === id);
                if (!book)
                    return;
                const val = prompt(`Set quantity for "${book.title}"`, String(book.quantity));
                if (val === null)
                    return;
                const qty = parseInt(val, 10);
                if (isNaN(qty) || qty < 0)
                    return notify_js_1.notify.warning("Invalid quantity");
                book.quantity = qty;
                book.updatedAt = new Date().toISOString();
                await (0, data_service_js_1.saveData)(appData);
                draw();
            });
        });
    }
    draw();
}
function escapeHtml(s) {
    const d = document.createElement("div");
    d.textContent = s;
    return d.innerHTML;
}
