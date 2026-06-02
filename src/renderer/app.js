"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const data_service_js_1 = require("./services/data-service.js");
const session_js_1 = require("./services/session.js");
const rbac_js_1 = require("./services/rbac.js");
const login_js_1 = require("./pages/login.js");
const dashboard_js_1 = require("./pages/dashboard.js");
const books_js_1 = require("./pages/books.js");
const categories_js_1 = require("./pages/categories.js");
const inventory_js_1 = require("./pages/inventory.js");
const pos_js_1 = require("./pages/pos.js");
const customers_js_1 = require("./pages/customers.js");
const suppliers_js_1 = require("./pages/suppliers.js");
const sales_js_1 = require("./pages/sales.js");
const reports_js_1 = require("./pages/reports.js");
const users_js_1 = require("./pages/users.js");
const settings_js_1 = require("./pages/settings.js");
const PAGE_TITLES = {
    dashboard: "Dashboard",
    books: "Book Management",
    categories: "Category Management",
    inventory: "Inventory Management",
    pos: "POS / Billing",
    customers: "Customer Management",
    suppliers: "Supplier Management",
    sales: "Sales Management",
    reports: "Reports",
    users: "User Management",
    settings: "Settings",
};
let currentPage = "dashboard";
let currentUser = null;
const appEl = document.getElementById("app");
async function init() {
    await (0, data_service_js_1.loadData)();
    (0, data_service_js_1.subscribeDataChange)(() => {
        if (!currentUser || currentPage === "pos")
            return;
        const content = document.getElementById("page-content");
        if (content)
            renderPage(content, currentUser);
    });
    const session = (0, session_js_1.getSession)();
    if (session) {
        currentUser = session;
        renderApp();
    }
    else {
        renderLoginScreen();
    }
}
function renderLoginScreen() {
    (0, login_js_1.renderLogin)(appEl, async (username, password) => {
        const result = await window.bookPos.login(username, password);
        if (!result.ok || !result.user) {
            throw new Error(result.error ?? "Login failed");
        }
        (0, session_js_1.setSession)(result.user);
        currentUser = result.user;
        currentPage = "dashboard";
        await (0, data_service_js_1.loadData)();
        renderApp();
    });
}
function renderApp() {
    if (!currentUser)
        return;
    const nav = (0, rbac_js_1.navForRole)(currentUser.role);
    if (!(0, rbac_js_1.canAccess)(currentUser.role, currentPage)) {
        currentPage = nav[0]?.id ?? "dashboard";
    }
    const storeName = (0, data_service_js_1.getCachedData)().settings.storeName;
    appEl.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar">
        <div class="sidebar-brand">
          <h2>📚 Book POS</h2>
          <span>${escapeHtml(storeName)}</span>
        </div>
        <nav id="sidebar-nav">
          ${nav
        .map((item) => `<button class="nav-link ${item.id === currentPage ? "active" : ""}" data-page="${item.id}">
              <span>${item.icon}</span> ${item.label}
            </button>`)
        .join("")}
        </nav>
        <div class="sidebar-footer">
          <div class="user-badge">
            <strong>${escapeHtml(currentUser.fullName)}</strong>
            ${(0, rbac_js_1.roleLabel)(currentUser.role)}
          </div>
          <button class="btn btn-secondary btn-sm" id="logout" style="width:100%">Sign Out</button>
        </div>
      </aside>
      <main class="main-content">
        <header class="topbar">
          <h1>${PAGE_TITLES[currentPage] ?? currentPage}</h1>
        </header>
        <div class="page-body" id="page-content"></div>
      </main>
    </div>
  `;
    appEl.querySelectorAll(".nav-link").forEach((btn) => {
        btn.addEventListener("click", () => {
            const page = btn.dataset.page;
            if (!(0, rbac_js_1.canAccess)(currentUser.role, page))
                return;
            currentPage = page;
            renderApp();
        });
    });
    appEl.querySelector("#logout")?.addEventListener("click", () => {
        (0, session_js_1.clearSession)();
        currentUser = null;
        renderLoginScreen();
    });
    const content = appEl.querySelector("#page-content");
    renderPage(content, currentUser);
}
function renderPage(container, user) {
    switch (currentPage) {
        case "dashboard":
            (0, dashboard_js_1.renderDashboard)(container, user);
            break;
        case "books":
            (0, books_js_1.renderBooks)(container);
            break;
        case "categories":
            (0, categories_js_1.renderCategories)(container);
            break;
        case "inventory":
            (0, inventory_js_1.renderInventory)(container);
            break;
        case "pos":
            (0, pos_js_1.renderPos)(container, user);
            break;
        case "customers":
            (0, customers_js_1.renderCustomers)(container);
            break;
        case "suppliers":
            (0, suppliers_js_1.renderSuppliers)(container);
            break;
        case "sales":
            (0, sales_js_1.renderSales)(container);
            break;
        case "reports":
            (0, reports_js_1.renderReports)(container);
            break;
        case "users":
            (0, users_js_1.renderUsers)(container);
            break;
        case "settings":
            (0, settings_js_1.renderSettings)(container);
            break;
        default:
            container.innerHTML = '<p class="empty-state">Page not found.</p>';
    }
}
function escapeHtml(s) {
    const d = document.createElement("div");
    d.textContent = s;
    return d.innerHTML;
}
init().catch(console.error);
