"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderDashboard = renderDashboard;
const data_service_js_1 = require("../services/data-service.js");
const chart_data_js_1 = require("../services/chart-data.js");
const charts_js_1 = require("../utils/charts.js");
function renderDashboard(container, user) {
    const data = (0, data_service_js_1.getCachedData)();
    const { settings, books, sales } = data;
    const todaySales = sales.filter((s) => s.status === "completed" && (0, data_service_js_1.isToday)(s.createdAt));
    const todayRevenue = todaySales.reduce((sum, s) => sum + s.total, 0);
    const totalStock = books.reduce((sum, b) => sum + b.quantity, 0);
    const lowStock = books.filter((b) => b.quantity <= b.lowStockThreshold);
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    const monthSales = sales.filter((s) => s.status === "completed" && new Date(s.createdAt) >= monthStart);
    const monthRevenue = monthSales.reduce((sum, s) => sum + s.total, 0);
    const roleCards = {
        administrator: `
      <div class="stats-grid">
        <div class="stat-card success"><div class="label">Today's Revenue</div><div class="value">${(0, data_service_js_1.formatCurrency)(todayRevenue, settings.currency)}</div></div>
        <div class="stat-card"><div class="label">Today's Transactions</div><div class="value">${todaySales.length}</div></div>
        <div class="stat-card"><div class="label">Total Stock Units</div><div class="value">${totalStock}</div></div>
        <div class="stat-card warning"><div class="label">Low Stock Items</div><div class="value">${lowStock.length}</div></div>
        <div class="stat-card"><div class="label">Month Revenue</div><div class="value">${(0, data_service_js_1.formatCurrency)(monthRevenue, settings.currency)}</div></div>
        <div class="stat-card"><div class="label">Books in Catalog</div><div class="value">${books.length}</div></div>
      </div>`,
        cashier: `
      <div class="stats-grid">
        <div class="stat-card success"><div class="label">Your Sales Today</div><div class="value">${todaySales.filter((s) => s.cashierId === user.id).length}</div></div>
        <div class="stat-card"><div class="label">Today's Store Revenue</div><div class="value">${(0, data_service_js_1.formatCurrency)(todayRevenue, settings.currency)}</div></div>
        <div class="stat-card"><div class="label">Books Available</div><div class="value">${books.filter((b) => b.quantity > 0).length}</div></div>
      </div>`,
        manager: `
      <div class="stats-grid">
        <div class="stat-card success"><div class="label">Today's Revenue</div><div class="value">${(0, data_service_js_1.formatCurrency)(todayRevenue, settings.currency)}</div></div>
        <div class="stat-card"><div class="label">Month Revenue</div><div class="value">${(0, data_service_js_1.formatCurrency)(monthRevenue, settings.currency)}</div></div>
        <div class="stat-card warning"><div class="label">Low Stock Alerts</div><div class="value">${lowStock.length}</div></div>
        <div class="stat-card"><div class="label">Active Customers</div><div class="value">${data.customers.length}</div></div>
      </div>`,
        inventory: `
      <div class="stats-grid">
        <div class="stat-card"><div class="label">Total Stock Units</div><div class="value">${totalStock}</div></div>
        <div class="stat-card warning"><div class="label">Low Stock Items</div><div class="value">${lowStock.length}</div></div>
        <div class="stat-card"><div class="label">Suppliers</div><div class="value">${data.suppliers.length}</div></div>
        <div class="stat-card"><div class="label">Pending Orders</div><div class="value">${data.supplierOrders.filter((o) => o.status === "pending").length}</div></div>
      </div>`,
    };
    const recentSales = [...sales]
        .filter((s) => s.status === "completed")
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 8);
    const last7 = (0, chart_data_js_1.getLast7DaysRevenue)(sales);
    const chartsHtml = user.role === "administrator" || user.role === "manager"
        ? (0, charts_js_1.renderChartsSection)(`
        <div class="panel">
          <h3>Revenue (Last 7 Days)</h3>
          ${(0, charts_js_1.renderBarChart)(last7.labels, last7.values)}
        </div>
        <div class="panel">
          <h3>Sales by Category</h3>
          ${(0, charts_js_1.renderPieChart)((0, chart_data_js_1.getSalesByCategory)(data))}
        </div>
        <div class="panel">
          <h3>Payment Methods</h3>
          ${(0, charts_js_1.renderPieChart)((0, chart_data_js_1.getPaymentMethodBreakdown)(sales))}
        </div>
      `)
        : user.role === "inventory"
            ? (0, charts_js_1.renderChartsSection)(`
        <div class="panel">
          <h3>Stock by Category</h3>
          ${(0, charts_js_1.renderPieChart)((0, chart_data_js_1.getStockByCategory)(data))}
        </div>
      `)
            : "";
    container.innerHTML = `
    ${roleCards[user.role]}
    ${chartsHtml}
    <div class="panel">
      <h3>Low Stock Alerts</h3>
      ${lowStock.length === 0
        ? '<p class="empty-state">All stock levels are healthy.</p>'
        : `<table><thead><tr><th>Title</th><th>ISBN</th><th>Qty</th><th>Threshold</th></tr></thead><tbody>
        ${lowStock
            .map((b) => `<tr><td>${escapeHtml(b.title)}</td><td>${escapeHtml(b.isbn)}</td><td><span class="badge badge-low">${b.quantity}</span></td><td>${b.lowStockThreshold}</td></tr>`)
            .join("")}
      </tbody></table>`}
    </div>
  ${user.role !== "inventory"
        ? `<div class="panel">
      <h3>Recent Sales</h3>
      ${recentSales.length === 0
            ? '<p class="empty-state">No sales yet. Complete a transaction in POS.</p>'
            : `<table><thead><tr><th>Invoice</th><th>Total</th><th>Cashier</th><th>Date</th></tr></thead><tbody>
        ${recentSales
                .map((s) => `<tr><td>${escapeHtml(s.invoiceNumber)}</td><td>${(0, data_service_js_1.formatCurrency)(s.total, settings.currency)}</td><td>${escapeHtml(s.cashierName)}</td><td>${(0, data_service_js_1.formatDate)(s.createdAt)}</td></tr>`)
                .join("")}
      </tbody></table>`}
    </div>`
        : ""}
  `;
}
function escapeHtml(s) {
    const d = document.createElement("div");
    d.textContent = s;
    return d.innerHTML;
}
