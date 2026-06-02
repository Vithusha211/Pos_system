"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.subscribeDataChange = subscribeDataChange;
exports.loadData = loadData;
exports.getCachedData = getCachedData;
exports.saveData = saveData;
exports.getAvailableStock = getAvailableStock;
exports.cartQtyForBook = cartQtyForBook;
exports.deductStockForSale = deductStockForSale;
exports.restoreStockForSale = restoreStockForSale;
exports.generateId = generateId;
exports.formatCurrency = formatCurrency;
exports.formatDate = formatDate;
exports.todayStart = todayStart;
exports.isToday = isToday;
let cache = null;
const dataChangeListeners = new Set();
function subscribeDataChange(listener) {
    dataChangeListeners.add(listener);
    return () => dataChangeListeners.delete(listener);
}
function notifyDataChange() {
    dataChangeListeners.forEach((listener) => listener());
}
async function loadData() {
    cache = await window.bookPos.getData();
    return cache;
}
function getCachedData() {
    if (!cache)
        throw new Error("Data not loaded");
    return cache;
}
async function saveData(data, options) {
    const payload = data ?? cache;
    if (!payload)
        throw new Error("Nothing to save");
    cache = payload;
    await window.bookPos.setData(payload);
    if (!options?.silent)
        notifyDataChange();
}
/** On-hand quantity minus units already held in an open POS cart. */
function getAvailableStock(bookId, reservedInCart = 0) {
    const book = getCachedData().books.find((b) => b.id === bookId);
    if (!book)
        return 0;
    return Math.max(0, book.quantity - reservedInCart);
}
function cartQtyForBook(cart, bookId) {
    return cart.find((item) => item.bookId === bookId)?.quantity ?? 0;
}
/** Decrease stock when a sale completes. Returns false if any line is oversold. */
function deductStockForSale(items) {
    const data = getCachedData();
    for (const item of items) {
        const book = data.books.find((b) => b.id === item.bookId);
        if (!book || book.quantity < item.quantity)
            return false;
    }
    const now = new Date().toISOString();
    for (const item of items) {
        const book = data.books.find((b) => b.id === item.bookId);
        book.quantity -= item.quantity;
        book.updatedAt = now;
    }
    return true;
}
/** Restore stock after refund. */
function restoreStockForSale(items) {
    const now = new Date().toISOString();
    const data = getCachedData();
    for (const item of items) {
        const book = data.books.find((b) => b.id === item.bookId);
        if (book) {
            book.quantity += item.quantity;
            book.updatedAt = now;
        }
    }
}
function generateId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
function formatCurrency(amount, currency = "USD") {
    return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount);
}
function formatDate(iso) {
    return new Date(iso).toLocaleString();
}
function todayStart() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
}
function isToday(iso) {
    return new Date(iso) >= todayStart();
}
