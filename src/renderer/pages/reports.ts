import {

  getCachedData,

  formatCurrency,

  isToday,

} from "../services/data-service.js";

import { notify } from "../utils/notify.js";

import {

  getLast7DaysRevenue,

  getSalesByCategory,

  getPaymentMethodBreakdown,

  getTopSellingBooks,

} from "../services/chart-data.js";

import { renderBarChart, renderPieChart, renderChartsSection } from "../utils/charts.js";

import type { Sale } from "../../shared/types.js";



type ReportPeriod = "daily" | "weekly" | "monthly";



const PERIOD_LABELS: Record<ReportPeriod, string> = {

  daily: "Today",

  weekly: "Last 7 days",

  monthly: "This month",

};



function getPeriodStart(period: ReportPeriod): Date {

  const start = new Date();

  start.setHours(0, 0, 0, 0);

  if (period === "daily") return start;

  if (period === "weekly") {

    start.setDate(start.getDate() - 6);

    return start;

  }

  start.setDate(1);

  return start;

}



function filterSalesByPeriod(sales: Sale[], period: ReportPeriod): Sale[] {

  const start = getPeriodStart(period);

  return sales.filter((s) => new Date(s.createdAt) >= start);

}



function bestSellersFromSales(

  sales: Sale[]

): { title: string; qty: number; revenue: number }[] {

  const bookQtySold = new Map<string, { title: string; qty: number; revenue: number }>();

  for (const sale of sales) {

    for (const item of sale.items) {

      const cur = bookQtySold.get(item.bookId) ?? {

        title: item.title,

        qty: 0,

        revenue: 0,

      };

      cur.qty += item.quantity;

      cur.revenue += item.unitPrice * item.quantity;

      bookQtySold.set(item.bookId, cur);

    }

  }

  return [...bookQtySold.values()].sort((a, b) => b.qty - a.qty).slice(0, 10);

}



export function renderReports(container: HTMLElement): void {

  let period: ReportPeriod = "monthly";



  function draw(): void {

    const data = getCachedData();

    const { settings, books, sales } = data;



    const completed = sales.filter((s) => s.status === "completed");

    const periodSales = filterSalesByPeriod(completed, period);

    const periodRevenue = periodSales.reduce((sum, s) => sum + s.total, 0);

    const profitEstimate = periodRevenue - periodRevenue * 0.6;

    const periodLabel = PERIOD_LABELS[period];



    const bestSellers = bestSellersFromSales(periodSales);



    const inventoryValue = books.reduce((sum, b) => sum + b.price * b.quantity, 0);

    const costEstimate = inventoryValue * 0.6;

    const lowStock = books.filter((b) => b.quantity <= b.lowStockThreshold);



    const chartSales =

      period === "daily"

        ? completed.filter((s) => isToday(s.createdAt))

        : periodSales;

    const last7 = getLast7DaysRevenue(

      period === "monthly" ? completed : chartSales

    );

    const topBooks = getTopSellingBooks(chartSales, 5);

    const categoryData = getSalesByCategory({ ...data, sales: chartSales });



    container.innerHTML = `

    <div class="toolbar">

      <label for="report-period">Report period</label>

      <select id="report-period">

        <option value="daily" ${period === "daily" ? "selected" : ""}>Daily</option>

        <option value="weekly" ${period === "weekly" ? "selected" : ""}>Weekly</option>

        <option value="monthly" ${period === "monthly" ? "selected" : ""}>Monthly</option>

      </select>

      <button class="btn btn-secondary" id="export-report">Export Report (PDF)</button>

    </div>



    <div class="stats-grid">

      <div class="stat-card success"><div class="label">${periodLabel} Sales</div><div class="value">${formatCurrency(periodRevenue, settings.currency)}</div></div>

      <div class="stat-card"><div class="label">Transactions (${periodLabel.toLowerCase()})</div><div class="value">${periodSales.length}</div></div>

      <div class="stat-card"><div class="label">Est. Profit (~40%)</div><div class="value">${formatCurrency(profitEstimate, settings.currency)}</div></div>

      <div class="stat-card"><div class="label">Inventory Value (retail)</div><div class="value">${formatCurrency(inventoryValue, settings.currency)}</div></div>

    </div>



    ${renderChartsSection(`

      <div class="panel">

        <h3>Revenue Trend (Last 7 Days)</h3>

        ${renderBarChart(last7.labels, last7.values)}

      </div>

      <div class="panel">

        <h3>Top Selling Books</h3>

        ${renderBarChart(topBooks.labels, topBooks.values)}

      </div>

      <div class="panel">

        <h3>Revenue by Category</h3>

        ${renderPieChart(categoryData)}

      </div>

      <div class="panel">

        <h3>Payment Methods</h3>

        ${renderPieChart(getPaymentMethodBreakdown(chartSales))}

      </div>

    `)}



    <div class="panel">

      <h3>Sales Report (${periodLabel.toLowerCase()})</h3>

      <p>${periodSales.length} transactions · ${formatCurrency(periodRevenue, settings.currency)} total revenue</p>

      <table style="margin-top:1rem">

        <thead><tr><th>Date</th><th>Invoice</th><th>Cashier</th><th>Total</th></tr></thead>

        <tbody>

          ${periodSales

            .slice(0, 20)

            .map(

              (s) =>

                `<tr><td>${new Date(s.createdAt).toLocaleDateString()}</td><td>${escapeHtml(s.invoiceNumber)}</td><td>${escapeHtml(s.cashierName)}</td><td>${formatCurrency(s.total, settings.currency)}</td></tr>`

            )

            .join("") || `<tr><td colspan='4'>No sales for ${periodLabel.toLowerCase()}</td></tr>`}

        </tbody>

      </table>

    </div>



    <div class="panel">

      <h3>Best-Selling Books (${periodLabel.toLowerCase()})</h3>

      <table>

        <thead><tr><th>Title</th><th>Units Sold</th><th>Revenue</th></tr></thead>

        <tbody>

          ${bestSellers

            .map(

              (b) =>

                `<tr><td>${escapeHtml(b.title)}</td><td>${b.qty}</td><td>${formatCurrency(b.revenue, settings.currency)}</td></tr>`

            )

            .join("") || "<tr><td colspan='3'>No sales data for this period</td></tr>"}

        </tbody>

      </table>

    </div>



    <div class="panel">

      <h3>Inventory Report</h3>

      <p>Total titles: ${books.length} · Low stock: ${lowStock.length} · Est. cost value: ${formatCurrency(costEstimate, settings.currency)}</p>

      <table style="margin-top:1rem">

        <thead><tr><th>Title</th><th>Qty</th><th>Unit Price</th><th>Retail Value</th></tr></thead>

        <tbody>

          ${books

            .map(

              (b) =>

                `<tr><td>${escapeHtml(b.title)}</td><td>${b.quantity}</td><td>${formatCurrency(b.price, settings.currency)}</td><td>${formatCurrency(b.price * b.quantity, settings.currency)}</td></tr>`

            )

            .join("")}

        </tbody>

      </table>

    </div>

  `;



    container.querySelector("#report-period")?.addEventListener("change", (e) => {

      period = (e.target as HTMLSelectElement).value as ReportPeriod;

      draw();

    });



    container.querySelector("#export-report")?.addEventListener("click", async () => {

      const html = buildPdfReportHtml(data, period);

      const result = await window.bookPos.exportReportPdf({

        html,

        defaultFileName: `book-pos-report-${period}-${new Date().toISOString().slice(0, 10)}.pdf`,

      });

      if (!result.ok && !result.cancelled) {

        notify.error(`PDF export failed: ${result.error ?? "Unknown error"}`);
      } else if (result.ok) {
        notify.success(`Report saved as PDF.\n${result.filePath ?? ""}`);
      }

    });

  }



  draw();

}



function escapeHtml(s: string): string {

  const d = document.createElement("div");

  d.textContent = s;

  return d.innerHTML;

}



function buildPdfReportHtml(

  data: ReturnType<typeof getCachedData>,

  period: ReportPeriod

): string {

  const { settings, books, sales } = data;

  const completed = sales.filter((s) => s.status === "completed");

  const periodSales = filterSalesByPeriod(completed, period);

  const periodRevenue = periodSales.reduce((sum, s) => sum + s.total, 0);

  const periodLabel = PERIOD_LABELS[period];

  const inventoryValue = books.reduce((sum, b) => sum + b.price * b.quantity, 0);

  const lowStock = books.filter((b) => b.quantity <= b.lowStockThreshold);

  const bestSellers = bestSellersFromSales(periodSales);



  return `<!doctype html>

<html>

<head>

  <meta charset="utf-8" />

  <title>Book POS Report</title>

  <style>

    body { font-family: Arial, sans-serif; color: #1f2937; margin: 24px; }

    h1, h2 { margin: 0 0 10px; }

    .meta { margin-bottom: 16px; color: #4b5563; }

    .kpis { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; margin-bottom: 20px; }

    .kpi { border: 1px solid #d1d5db; border-radius: 6px; padding: 8px 10px; }

    .kpi-label { font-size: 12px; color: #6b7280; }

    .kpi-value { font-size: 18px; font-weight: 700; }

    table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }

    th, td { border: 1px solid #d1d5db; padding: 6px 8px; font-size: 12px; text-align: left; }

    th { background: #f3f4f6; }

    .section { margin-top: 16px; }

  </style>

</head>

<body>

  <h1>${escapeXml(settings.storeName)} - Report</h1>

  <p class="meta">Generated: ${escapeXml(new Date().toLocaleString())} · Period: ${escapeXml(periodLabel)}</p>



  <div class="kpis">

    <div class="kpi"><div class="kpi-label">${escapeXml(periodLabel)} Revenue</div><div class="kpi-value">${escapeXml(formatCurrency(periodRevenue, settings.currency))}</div></div>

    <div class="kpi"><div class="kpi-label">Transactions</div><div class="kpi-value">${periodSales.length}</div></div>

    <div class="kpi"><div class="kpi-label">Inventory Value</div><div class="kpi-value">${escapeXml(formatCurrency(inventoryValue, settings.currency))}</div></div>

    <div class="kpi"><div class="kpi-label">Low Stock Items</div><div class="kpi-value">${lowStock.length}</div></div>

  </div>



  <div class="section">

    <h2>Sales Report (${escapeXml(periodLabel)})</h2>

    <table>

      <thead><tr><th>Date</th><th>Invoice</th><th>Cashier</th><th>Total</th></tr></thead>

      <tbody>

        ${

          periodSales

            .slice(0, 30)

            .map(

              (s) =>

                `<tr><td>${escapeXml(new Date(s.createdAt).toLocaleDateString())}</td><td>${escapeXml(s.invoiceNumber)}</td><td>${escapeXml(s.cashierName)}</td><td>${escapeXml(formatCurrency(s.total, settings.currency))}</td></tr>`

            )

            .join("") || `<tr><td colspan='4'>No sales for ${escapeXml(periodLabel.toLowerCase())}</td></tr>`

        }

      </tbody>

    </table>

  </div>



  <div class="section">

    <h2>Best-Selling Books (${escapeXml(periodLabel)})</h2>

    <table>

      <thead><tr><th>Title</th><th>Units Sold</th><th>Revenue</th></tr></thead>

      <tbody>

        ${

          bestSellers

            .map(

              (b) =>

                `<tr><td>${escapeXml(b.title)}</td><td>${b.qty}</td><td>${escapeXml(formatCurrency(b.revenue, settings.currency))}</td></tr>`

            )

            .join("") || "<tr><td colspan='3'>No sales data for this period</td></tr>"

        }

      </tbody>

    </table>

  </div>



  <div class="section">

    <h2>Inventory Report</h2>

    <table>

      <thead><tr><th>Title</th><th>Qty</th><th>Unit Price</th><th>Retail Value</th></tr></thead>

      <tbody>

        ${books

          .map(

            (b) =>

              `<tr><td>${escapeXml(b.title)}</td><td>${b.quantity}</td><td>${escapeXml(formatCurrency(b.price, settings.currency))}</td><td>${escapeXml(formatCurrency(b.price * b.quantity, settings.currency))}</td></tr>`

          )

          .join("")}

      </tbody>

    </table>

  </div>

</body>

</html>`;

}



function escapeXml(value: string): string {

  return value

    .replace(/&/g, "&amp;")

    .replace(/</g, "&lt;")

    .replace(/>/g, "&gt;")

    .replace(/"/g, "&quot;")

    .replace(/'/g, "&apos;");

}

