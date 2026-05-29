import {

  getCachedData,

  saveData,

  formatCurrency,

  formatDate,

  isToday,

  restoreStockForSale,

} from "../services/data-service.js";

import {

  downloadInvoicePdf,

  printInvoice,

  saleToInvoiceDetails,

} from "../utils/invoice.js";

import { notify, showConfirm } from "../utils/notify.js";

import type { Sale } from "../../shared/types.js";



export function renderSales(container: HTMLElement): void {

  let filter: "all" | "today" | "month" = "all";



  function draw(): void {

    const data = getCachedData();

    const monthStart = new Date();

    monthStart.setDate(1);

    monthStart.setHours(0, 0, 0, 0);



    let sales = [...data.sales].sort(

      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()

    );

    if (filter === "today") sales = sales.filter((s) => isToday(s.createdAt));

    if (filter === "month")

      sales = sales.filter((s) => new Date(s.createdAt) >= monthStart);



    const completed = sales.filter((s) => s.status === "completed");

    const revenue = completed.reduce((sum, s) => sum + s.total, 0);



    container.innerHTML = `

      <div class="stats-grid">

        <div class="stat-card"><div class="label">Transactions</div><div class="value">${sales.length}</div></div>

        <div class="stat-card success"><div class="label">Revenue (filtered)</div><div class="value">${formatCurrency(revenue, data.settings.currency)}</div></div>

      </div>

      <div class="toolbar">

        <select id="sales-filter">

          <option value="all" ${filter === "all" ? "selected" : ""}>All time</option>

          <option value="today" ${filter === "today" ? "selected" : ""}>Today</option>

          <option value="month" ${filter === "month" ? "selected" : ""}>This month</option>

        </select>

      </div>

      <div class="panel">

        <table>

          <thead>

            <tr><th>Invoice</th><th>Items</th><th>Total</th><th>Cashier</th><th>Payment</th><th>Status</th><th>Date</th><th>Actions</th></tr>

          </thead>

          <tbody>

            ${sales

              .map(

                (s) => `<tr>

              <td>${escapeHtml(s.invoiceNumber)}</td>

              <td>${s.items.map((i) => `${escapeHtml(i.title)}×${i.quantity}`).join(", ")}</td>

              <td>${formatCurrency(s.total, data.settings.currency)}</td>

              <td>${escapeHtml(s.cashierName)}</td>

              <td>${s.paymentMethod}</td>

              <td><span class="badge ${s.status === "completed" ? "badge-ok" : "badge-danger"}">${s.status}</span></td>

              <td>${formatDate(s.createdAt)}</td>

              <td>

                <div class="table-actions">

                  <button class="btn btn-sm btn-secondary" data-detail="${s.id}">Details</button>

                  <button class="btn btn-sm btn-secondary" data-print="${s.id}">Print</button>

                  <button class="btn btn-sm btn-secondary" data-pdf="${s.id}">PDF</button>

                  ${

                    s.status === "completed"

                      ? `<button class="btn btn-sm btn-danger" data-refund="${s.id}">Refund</button>`

                      : ""

                  }

                </div>

              </td>

            </tr>`

              )

              .join("") || '<tr><td colspan="8" class="empty-state">No sales records</td></tr>'}

          </tbody>

        </table>

      </div>

      <div class="invoice-print" id="invoice-print"></div>

    `;



    container.querySelector("#sales-filter")?.addEventListener("change", (e) => {

      filter = (e.target as HTMLSelectElement).value as typeof filter;

      draw();

    });



    container.querySelectorAll("[data-detail]").forEach((btn) => {

      btn.addEventListener("click", () => {

        const sale = getCachedData().sales.find(

          (s) => s.id === (btn as HTMLElement).dataset.detail

        );

        if (sale) showSaleDetail(sale, () => printSale(sale.id));

      });

    });



    container.querySelectorAll("[data-print]").forEach((btn) => {

      btn.addEventListener("click", () => {

        printSale((btn as HTMLElement).dataset.print!);

      });

    });



    container.querySelectorAll("[data-pdf]").forEach((btn) => {

      btn.addEventListener("click", async () => {

        const data = getCachedData();

        const sale = data.sales.find((s) => s.id === (btn as HTMLElement).dataset.pdf);

        if (!sale) return;

        const result = await downloadInvoicePdf(saleToInvoiceDetails(sale, data));

        if (!result.ok && !result.cancelled) {

          notify.error(`PDF download failed: ${result.error ?? "Unknown error"}`);

        } else if (result.ok) {

          notify.success(`Receipt saved as PDF.\n${result.filePath ?? ""}`);

        }

      });

    });



    container.querySelectorAll("[data-refund]").forEach((btn) => {

      btn.addEventListener("click", async () => {

        if (
          !(await showConfirm("Process Refund", "Process full refund? Stock will be restored.", {
            confirmLabel: "Refund",
            danger: true,
          }))
        )
          return;

        const appData = getCachedData();

        const sale = appData.sales.find((s) => s.id === (btn as HTMLElement).dataset.refund);

        if (!sale || sale.status !== "completed") return;



        restoreStockForSale(sale.items);

        const now = new Date().toISOString();

        if (sale.customerId) {

          const customer = appData.customers.find((c) => c.id === sale.customerId);

          if (customer) {

            customer.loyaltyPoints = Math.max(

              0,

              customer.loyaltyPoints - Math.floor(sale.total)

            );

          }

        }

        sale.status = "refunded";

        sale.refundedAt = now;

        await saveData(appData);

        draw();

      });

    });

  }



  function printSale(saleId: string): void {

    const data = getCachedData();

    const sale = data.sales.find((s) => s.id === saleId);

    if (!sale) return;

    printInvoice(saleToInvoiceDetails(sale, data));

  }



  draw();

}



function showSaleDetail(sale: Sale, onPrint: () => void): void {

  const data = getCachedData();

  const customer = sale.customerId

    ? data.customers.find((c) => c.id === sale.customerId)

    : undefined;

  const currency = data.settings.currency;



  const overlay = document.createElement("div");

  overlay.className = "modal-overlay";

  overlay.innerHTML = `

    <div class="modal" style="max-width:640px">

      <h2>Sale Details — ${escapeHtml(sale.invoiceNumber)}</h2>

      <div class="sale-detail-meta">

        <p><strong>Date:</strong> ${formatDate(sale.createdAt)}</p>

        <p><strong>Cashier:</strong> ${escapeHtml(sale.cashierName)}</p>

        <p><strong>Customer:</strong> ${escapeHtml(customer?.name ?? "none")}</p>

        <p><strong>Payment:</strong> ${escapeHtml(sale.paymentMethod)}</p>

        <p><strong>Status:</strong> <span class="badge ${sale.status === "completed" ? "badge-ok" : "badge-danger"}">${sale.status}</span></p>

        ${

          sale.refundedAt

            ? `<p><strong>Refunded:</strong> ${formatDate(sale.refundedAt)}</p>`

            : ""

        }

      </div>

      <table>

        <thead>

          <tr><th>Item</th><th>Qty</th><th>Unit Price</th><th>Amount</th></tr>

        </thead>

        <tbody>

          ${sale.items

            .map(

              (i) =>

                `<tr>

                  <td>${escapeHtml(i.title)}</td>

                  <td>${i.quantity}</td>

                  <td>${formatCurrency(i.unitPrice, currency)}</td>

                  <td>${formatCurrency(i.unitPrice * i.quantity, currency)}</td>

                </tr>`

            )

            .join("")}

        </tbody>

      </table>

      <div class="sale-detail-totals">

        <p>Subtotal: ${formatCurrency(sale.subtotal, currency)}</p>

        <p>Discount (${sale.discountPercent}%): −${formatCurrency(sale.discountAmount, currency)}</p>

        <p>Tax (${sale.taxPercent}%): ${formatCurrency(sale.taxAmount, currency)}</p>

        <p><strong>Total: ${formatCurrency(sale.total, currency)}</strong></p>

      </div>

      <div class="modal-actions">

        <button class="btn btn-secondary" id="detail-print">Print</button>

        <button class="btn btn-secondary" id="detail-pdf">PDF</button>

        <button class="btn btn-secondary" id="detail-close">Close</button>

      </div>

    </div>

  `;



  document.body.appendChild(overlay);

  const close = () => overlay.remove();

  overlay.querySelector("#detail-close")?.addEventListener("click", close);

  overlay.querySelector("#detail-print")?.addEventListener("click", () => {

    onPrint();

  });

  overlay.querySelector("#detail-pdf")?.addEventListener("click", async () => {

    const result = await downloadInvoicePdf(saleToInvoiceDetails(sale, data));

    if (!result.ok && !result.cancelled) {

      notify.error(`PDF download failed: ${result.error ?? "Unknown error"}`);

    } else if (result.ok) {

      notify.success(`Receipt saved as PDF.\n${result.filePath ?? ""}`);

    }

  });

  overlay.addEventListener("click", (e) => {

    if (e.target === overlay) close();

  });

}



function escapeHtml(s: string): string {

  const d = document.createElement("div");

  d.textContent = s;

  return d.innerHTML;

}


