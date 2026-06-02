import {
  getCachedData,
  saveData,
  formatCurrency,
  isBookLowStock,
} from "../services/data-service.js";
import { notify } from "../utils/notify.js";

export function renderInventory(container: HTMLElement): void {
  function draw(): void {
    const data = getCachedData();
    const lowStock = data.books.filter(isBookLowStock);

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
                const low = isBookLowStock(b);
                return `<tr class="${low ? "row-low-stock" : ""}">
                  <td>${escapeHtml(b.title)}</td>
                  <td>${escapeHtml(b.isbn)}</td>
                  <td>${formatCurrency(b.price, data.settings.currency)}</td>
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
      const fd = new FormData(e.target as HTMLFormElement);
      const bookId = String(fd.get("bookId"));
      const addQty = Number(fd.get("addQty"));
      const appData = getCachedData();
      const book = appData.books.find((b) => b.id === bookId);
      if (!book) return;
      book.quantity += addQty;
      book.updatedAt = new Date().toISOString();
      await saveData(appData);
      draw();
    });

    container.querySelectorAll("[data-set]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = (btn as HTMLElement).dataset.set!;
        const appData = getCachedData();
        const book = appData.books.find((b) => b.id === id);
        if (!book) return;
        const val = prompt(`Set quantity for "${book.title}"`, String(book.quantity));
        if (val === null) return;
        const qty = parseInt(val, 10);
        if (isNaN(qty) || qty < 0) return notify.warning("Invalid quantity");
        book.quantity = qty;
        book.updatedAt = new Date().toISOString();
        await saveData(appData);
        draw();
      });
    });
  }

  draw();
}

function escapeHtml(s: string): string {
  const d = document.createElement("div");
  d.textContent = s;
  return d.innerHTML;
}
