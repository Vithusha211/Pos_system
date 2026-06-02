import type { SessionUser } from "../shared/types.js";
import {
  loadData,
  getCachedData,
  subscribeDataChange,
  countLowStockBooks,
} from "./services/data-service.js";
import { getSession, setSession, clearSession, setToken, getToken } from "./services/session.js";
import { apiLogin } from "./services/api-client.js";
import { canAccess, navForRole, roleLabel } from "./services/rbac.js";
import { renderLogin } from "./pages/login.js";
import { renderDashboard } from "./pages/dashboard.js";
import { renderBooks } from "./pages/books.js";
import { renderCategories } from "./pages/categories.js";
import { renderInventory } from "./pages/inventory.js";
import { renderPos } from "./pages/pos.js";
import { renderCustomers } from "./pages/customers.js";
import { renderSuppliers } from "./pages/suppliers.js";
import { renderSales } from "./pages/sales.js";
import { renderReports } from "./pages/reports.js";
import { renderUsers } from "./pages/users.js";
import { renderSettings } from "./pages/settings.js";

const PAGE_TITLES: Record<string, string> = {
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
let currentUser: SessionUser | null = null;

const appEl = document.getElementById("app")!;

async function init(): Promise<void> {
  subscribeDataChange(() => {
    refreshBooksNavBadge();
    if (!currentUser || currentPage === "pos") return;
    const content = document.getElementById("page-content");
    if (content) renderPage(content, currentUser);
  });
  const session = getSession();
  if (session) {
    currentUser = session;
    try {
      await loadData();
      renderApp();
    } catch {
      clearSession();
      renderLoginScreen();
    }
  } else {
    renderLoginScreen();
  }
}

function renderLoginScreen(): void {
  renderLogin(appEl, async (username, password) => {
    try {
      const api = await apiLogin(username, password);
      setToken(api.token);
      setSession(api.user);
      currentUser = api.user;
    } catch {
      const result = await window.bookPos.login(username, password);
      if (!result.ok || !result.user) {
        throw new Error(result.error ?? "Login failed. Is the API server running?");
      }
      setSession(result.user);
      currentUser = result.user;
    }
    currentPage = "dashboard";
    await loadData();
    renderApp();
  });
}

function renderApp(): void {
  if (!currentUser) return;

  const pageAccess = getCachedData().settings.pageAccess;
  const nav = navForRole(currentUser.role, pageAccess);
  if (!canAccess(currentUser.role, currentPage, pageAccess)) {
    currentPage = nav[0]?.id ?? "dashboard";
  }

  const storeName = getCachedData().settings.storeName;
  const lowStockCount = getLowStockCount();

  appEl.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar">
        <div class="sidebar-brand">
          <h2>📚 Book POS</h2>
          <span>${escapeHtml(storeName)}</span>
        </div>
        <nav id="sidebar-nav">
          ${nav.map((item) => renderNavLink(item, item.id === currentPage, lowStockCount)).join("")}
        </nav>
        <div class="sidebar-footer">
          <div class="user-badge">
            <strong>${escapeHtml(currentUser.fullName)}</strong>
            ${roleLabel(currentUser.role)}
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
      const page = (btn as HTMLElement).dataset.page!;
      if (!canAccess(currentUser!.role, page, getCachedData().settings.pageAccess)) return;
      currentPage = page;
      renderApp();
    });
  });

  appEl.querySelector("#logout")?.addEventListener("click", () => {
    clearSession();
    currentUser = null;
    renderLoginScreen();
  });

  refreshBooksNavBadge();

  const content = appEl.querySelector("#page-content") as HTMLElement;
  renderPage(content, currentUser);
}

function getLowStockCount(): number {
  try {
    return countLowStockBooks();
  } catch {
    return 0;
  }
}

function formatLowStockBadge(count: number): string {
  return count > 99 ? "99+" : String(count);
}

function renderNavLink(
  item: { id: string; label: string; icon: string },
  active: boolean,
  lowStockCount: number
): string {
  const badge =
    item.id === "books" && lowStockCount > 0
      ? `<span class="nav-badge" data-low-stock-badge aria-label="${lowStockCount} low stock">${formatLowStockBadge(lowStockCount)}</span>`
      : "";
  return `<button type="button" class="nav-link ${active ? "active" : ""}" data-page="${item.id}">
    <span class="nav-link-text"><span class="nav-link-icon" aria-hidden="true">${item.icon}</span> ${item.label}</span>
    ${badge}
  </button>`;
}

function refreshBooksNavBadge(): void {
  const booksLink = document.querySelector<HTMLButtonElement>('.nav-link[data-page="books"]');
  if (!booksLink || !currentUser) return;

  const count = getLowStockCount();
  const existing = booksLink.querySelector<HTMLElement>("[data-low-stock-badge]");

  if (count <= 0) {
    existing?.remove();
    return;
  }

  const display = formatLowStockBadge(count);
  if (existing) {
    existing.textContent = display;
    existing.setAttribute("aria-label", `${count} low stock`);
    return;
  }

  const badge = document.createElement("span");
  badge.className = "nav-badge";
  badge.dataset.lowStockBadge = "";
  badge.textContent = display;
  badge.setAttribute("aria-label", `${count} low stock`);
  booksLink.appendChild(badge);
}

function renderPage(container: HTMLElement, user: SessionUser): void {
  switch (currentPage) {
    case "dashboard":
      renderDashboard(container, user);
      break;
    case "books":
      renderBooks(container);
      break;
    case "categories":
      renderCategories(container);
      break;
    case "inventory":
      renderInventory(container);
      break;
    case "pos":
      renderPos(container, user);
      break;
    case "customers":
      renderCustomers(container);
      break;
    case "suppliers":
      renderSuppliers(container);
      break;
    case "sales":
      renderSales(container);
      break;
    case "reports":
      renderReports(container);
      break;
    case "users":
      renderUsers(container);
      break;
    case "settings":
      renderSettings(container);
      break;
    default:
      container.innerHTML = '<p class="empty-state">Page not found.</p>';
  }
}

function escapeHtml(s: string): string {
  const d = document.createElement("div");
  d.textContent = s;
  return d.innerHTML;
}

init().catch((err) => {
  console.error(err);
  appEl.innerHTML = `
    <div class="login-screen">
      <div class="login-card">
        <h1>📚 Book Haven Store</h1>
        <p class="error-msg">Failed to start: ${err instanceof Error ? err.message : String(err)}</p>
        <p class="subtitle">Try signing in again after restarting the app.</p>
      </div>
    </div>`;
});
