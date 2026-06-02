"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.chartColor = chartColor;
exports.getLast7DaysRevenue = getLast7DaysRevenue;
exports.getSalesByCategory = getSalesByCategory;
exports.getPaymentMethodBreakdown = getPaymentMethodBreakdown;
exports.getTopSellingBooks = getTopSellingBooks;
exports.getStockByCategory = getStockByCategory;
const COLORS = [
    "#0FA4AF",
    "#024950",
    "#964734",
    "#AFDDE5",
    "#003135",
    "#5ec4cc",
    "#c47a66",
    "#7ab8c4",
];
function chartColor(index) {
    return COLORS[index % COLORS.length];
}
function getLast7DaysRevenue(sales) {
    const days = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        d.setHours(0, 0, 0, 0);
        const end = new Date(d);
        end.setHours(23, 59, 59, 999);
        const label = d.toLocaleDateString(undefined, { weekday: "short" });
        const value = sales
            .filter((s) => s.status === "completed")
            .filter((s) => {
            const t = new Date(s.createdAt);
            return t >= d && t <= end;
        })
            .reduce((sum, s) => sum + s.total, 0);
        days.push({ label, value });
    }
    return { labels: days.map((d) => d.label), values: days.map((d) => d.value) };
}
function getSalesByCategory(data) {
    const map = new Map();
    const bookCategory = new Map(data.books.map((b) => [b.id, b.category]));
    for (const sale of data.sales) {
        if (sale.status !== "completed")
            continue;
        for (const item of sale.items) {
            const category = bookCategory.get(item.bookId) ?? "Other";
            const revenue = item.unitPrice * item.quantity;
            map.set(category, (map.get(category) ?? 0) + revenue);
        }
    }
    return [...map.entries()]
        .map(([label, value], i) => ({ label, value, color: chartColor(i) }))
        .filter((s) => s.value > 0)
        .sort((a, b) => b.value - a.value);
}
function getPaymentMethodBreakdown(sales) {
    const map = new Map();
    for (const sale of sales) {
        if (sale.status !== "completed")
            continue;
        const key = sale.paymentMethod.charAt(0).toUpperCase() + sale.paymentMethod.slice(1);
        map.set(key, (map.get(key) ?? 0) + sale.total);
    }
    return [...map.entries()].map(([label, value], i) => ({
        label,
        value,
        color: chartColor(i),
    }));
}
function getTopSellingBooks(sales, limit = 5) {
    const map = new Map();
    for (const sale of sales) {
        if (sale.status !== "completed")
            continue;
        for (const item of sale.items) {
            map.set(item.title, (map.get(item.title) ?? 0) + item.quantity);
        }
    }
    const sorted = [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit);
    return {
        labels: sorted.map(([title]) => (title.length > 18 ? `${title.slice(0, 16)}…` : title)),
        values: sorted.map(([, qty]) => qty),
    };
}
function getStockByCategory(data) {
    const map = new Map();
    for (const book of data.books) {
        map.set(book.category, (map.get(book.category) ?? 0) + book.quantity);
    }
    return [...map.entries()]
        .map(([label, value], i) => ({ label, value, color: chartColor(i) }))
        .sort((a, b) => b.value - a.value);
}
