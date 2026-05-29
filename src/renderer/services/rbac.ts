import type { UserRole } from "../../shared/types";

export type NavItem = {
  id: string;
  label: string;
  icon: string;
  roles: UserRole[];
};

export const NAV_ITEMS: NavItem[] = [
  { id: "dashboard", label: "Dashboard", icon: "📊", roles: ["administrator", "cashier", "manager", "inventory"] },
  { id: "books", label: "Books", icon: "📚", roles: ["administrator", "manager", "inventory"] },
  { id: "categories", label: "Categories", icon: "🏷️", roles: ["administrator", "manager", "inventory"] },
  { id: "inventory", label: "Inventory", icon: "📦", roles: ["administrator", "manager", "inventory"] },
  { id: "pos", label: "POS / Billing", icon: "🛒", roles: ["administrator", "cashier"] },
  { id: "customers", label: "Customers", icon: "👥", roles: ["administrator", "cashier", "manager"] },
  { id: "suppliers", label: "Suppliers", icon: "🏭", roles: ["administrator", "inventory", "manager"] },
  { id: "sales", label: "Sales", icon: "💰", roles: ["administrator", "cashier", "manager"] },
  { id: "reports", label: "Reports", icon: "📈", roles: ["administrator", "manager"] },
  { id: "users", label: "Users", icon: "🔐", roles: ["administrator"] },
  { id: "settings", label: "Settings", icon: "⚙️", roles: ["administrator"] },
];

export function canAccess(role: UserRole, pageId: string): boolean {
  const item = NAV_ITEMS.find((n) => n.id === pageId);
  return item ? item.roles.includes(role) : false;
}

export function navForRole(role: UserRole): NavItem[] {
  return NAV_ITEMS.filter((n) => n.roles.includes(role));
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
