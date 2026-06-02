import type { UserRole } from "./types";

export const ALL_USER_ROLES: UserRole[] = ["administrator", "cashier", "manager", "inventory"];

/** Page ids used for navigation and access control (includes settings). */
export const PAGE_ACCESS_DEFS: { id: string; label: string }[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "books", label: "Books" },
  { id: "categories", label: "Categories" },
  { id: "inventory", label: "Inventory" },
  { id: "pos", label: "POS / Billing" },
  { id: "customers", label: "Customers" },
  { id: "suppliers", label: "Suppliers" },
  { id: "sales", label: "Sales" },
  { id: "reports", label: "Reports" },
  { id: "users", label: "Users" },
  { id: "settings", label: "Settings" },
];

/** Default role access per page (matches original hard-coded RBAC). */
export const DEFAULT_PAGE_ACCESS: Record<string, UserRole[]> = {
  dashboard: ["administrator", "cashier", "manager", "inventory"],
  books: ["administrator", "manager", "inventory"],
  categories: ["administrator", "manager", "inventory"],
  inventory: ["administrator", "manager", "inventory"],
  pos: ["administrator", "cashier"],
  customers: ["administrator", "cashier", "manager"],
  suppliers: ["administrator", "inventory", "manager"],
  sales: ["administrator", "cashier", "manager"],
  reports: ["administrator", "manager"],
  users: ["administrator"],
  settings: ["administrator"],
};

const ADMIN_ONLY_PAGES = new Set(["settings", "users"]);

export function normalizePageAccess(
  input?: Record<string, UserRole[]>
): Record<string, UserRole[]> {
  const result: Record<string, UserRole[]> = {};
  for (const { id } of PAGE_ACCESS_DEFS) {
    const defaults = DEFAULT_PAGE_ACCESS[id] ?? [];
    const raw = input?.[id];
    const roles = Array.isArray(raw)
      ? raw.filter((r): r is UserRole => ALL_USER_ROLES.includes(r as UserRole))
      : [...defaults];
    result[id] = [...new Set(roles)];
    if (ADMIN_ONLY_PAGES.has(id) && !result[id].includes("administrator")) {
      result[id].push("administrator");
    }
  }
  return result;
}

export function roleCanAccessPage(
  role: UserRole,
  pageId: string,
  pageAccess: Record<string, UserRole[]>
): boolean {
  if (role === "administrator" && ADMIN_ONLY_PAGES.has(pageId)) return true;
  const allowed = pageAccess[pageId];
  return allowed ? allowed.includes(role) : false;
}
