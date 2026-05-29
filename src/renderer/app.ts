import type { SessionUser } from "../shared/types.js";
import { loadData, getCachedData, subscribeDataChange } from "./services/data-service.js";
import { getSession, setSession, clearSession } from "./services/session.js";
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
  await loadData();
  subscribeDataChange(() => {
    if (!currentUser || currentPage === "pos") return;
    const content = document.getElementById("page-content");
    if (content) renderPage(content, currentUser);
  });
  const session = getSession();
  if (session) {
    currentUser = session;
    renderApp();
  } else {
    renderLoginScreen();
  }
}

function renderLoginScreen(): void {
  renderLogin(appEl, async (username, password) => {
    const result = await window.bookPos.login(username, password);
    if (!result.ok || !result.user) {
      throw new Error(result.error ?? "Login failed");
    }
    setSession(result.user);
    currentUser = result.user;
    currentPage = "dashboard";
    await loadData();
    renderApp();
  });
}

function renderApp(): void {
  if (!currentUser) return;

  const nav = navForRole(currentUser.role);
  if (!canAccess(currentUser.role, currentPage)) {
    currentPage = nav[0]?.id ?? "dashboard";
  }

  const storeName = getCachedData().settings.storeName;

  appEl.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar">
        <div class="sidebar-brand">
          <h2>📚 Book POS</h2>
          <span>${escapeHtml(storeName)}</span>
        </div>
        <nav id="sidebar-nav">
          ${nav
            .map(
              (item) =>
                `<button class="nav-link ${item.id === currentPage ? "active" : ""}" data-page="${item.id}">
              <span>${item.icon}</span> ${item.label}
            </button>`
            )
            .join("")}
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
      if (!canAccess(currentUser!.role, page)) return;
      currentPage = page;
      renderApp();
    });
  });

  appEl.querySelector("#logout")?.addEventListener("click", () => {
    clearSession();
    currentUser = null;
    renderLoginScreen();
  });

  const content = appEl.querySelector("#page-content") as HTMLElement;
  renderPage(content, currentUser);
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

init().catch(console.error);
