import type { UserRole } from "./types";

export const ALL_USER_ROLES: UserRole[] = ["administrator", "cashier", "manager", "inventory"];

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

export function settingsFromDoc(doc: {
  storeName: string;
  taxPercent: number;
  currency: string;
  lowStockDefault: number;
  pageAccess?: Record<string, UserRole[]>;
}) {
  return {
    storeName: doc.storeName,
    taxPercent: doc.taxPercent,
    currency: doc.currency,
    lowStockDefault: doc.lowStockDefault,
    pageAccess: normalizePageAccess(doc.pageAccess),
  };
}
