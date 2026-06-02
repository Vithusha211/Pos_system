"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NAV_ITEMS = void 0;
exports.canAccess = canAccess;
exports.navForRole = navForRole;
exports.roleLabel = roleLabel;
exports.NAV_ITEMS = [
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
function canAccess(role, pageId) {
    const item = exports.NAV_ITEMS.find((n) => n.id === pageId);
    return item ? item.roles.includes(role) : false;
}
function navForRole(role) {
    return exports.NAV_ITEMS.filter((n) => n.roles.includes(role));
}
function roleLabel(role) {
    const labels = {
        administrator: "Administrator / Owner",
        cashier: "Cashier",
        manager: "Store Manager",
        inventory: "Inventory Staff",
    };
    return labels[role];
}
