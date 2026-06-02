import type { UserRole } from "../../shared/types.js";
import {
  DEFAULT_PAGE_ACCESS,
  normalizePageAccess,
  roleCanAccessPage,
} from "../../shared/page-access.js";

export type NavItem = {
  id: string;
  label: string;
  icon: string;
};

export const NAV_ITEMS: NavItem[] = [
  { id: "dashboard", label: "Dashboard", icon: "📊" },
  { id: "books", label: "Books", icon: "📚" },
  { id: "categories", label: "Categories", icon: "🏷️" },
  { id: "inventory", label: "Inventory", icon: "📦" },
  { id: "pos", label: "POS / Billing", icon: "🛒" },
  { id: "customers", label: "Customers", icon: "👥" },
  { id: "suppliers", label: "Suppliers", icon: "🏭" },
  { id: "sales", label: "Sales", icon: "💰" },
  { id: "reports", label: "Reports", icon: "📈" },
  { id: "users", label: "Users", icon: "🔐" },
  { id: "settings", label: "Settings", icon: "⚙️" },
];

export { normalizePageAccess, DEFAULT_PAGE_ACCESS };

export function getPageAccess(
  pageAccess?: Record<string, UserRole[]>
): Record<string, UserRole[]> {
  return normalizePageAccess(pageAccess);
}

export function canAccess(
  role: UserRole,
  pageId: string,
  pageAccess?: Record<string, UserRole[]>
): boolean {
  return roleCanAccessPage(role, pageId, getPageAccess(pageAccess));
}

export function navForRole(
  role: UserRole,
  pageAccess?: Record<string, UserRole[]>
): NavItem[] {
  const access = getPageAccess(pageAccess);
  return NAV_ITEMS.filter((n) => roleCanAccessPage(role, n.id, access));
}

export function roleLabel(role: UserRole): string {
  const labels: Record<UserRole, string> = {
    administrator: "Administrator / Owner",
    cashier: "Cashier",
    manager: "Store Manager",
    inventory: "Inventory Staff",
  };
  return labels[role];
}
