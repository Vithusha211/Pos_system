import type { AppData, Book, CartItem } from "../../shared/types";
import { apiFetch, useApiBackend } from "./api-client.js";

let cache: AppData | null = null;
const dataChangeListeners = new Set<() => void>();

export function subscribeDataChange(listener: () => void): () => void {
  dataChangeListeners.add(listener);
  return () => dataChangeListeners.delete(listener);
}

function notifyDataChange(): void {
  dataChangeListeners.forEach((listener) => listener());
}

export async function loadData(): Promise<AppData> {
  if (useApiBackend()) {
    cache = await apiFetch<AppData>("/api/data");
    return cache;
  }
  cache = await window.bookPos.getData();
  return cache;
}

export function getCachedData(): AppData {
  if (!cache) throw new Error("Data not loaded");
  return cache;
}

export function isBookLowStock(book: Pick<Book, "quantity" | "lowStockThreshold">): boolean {
  return book.quantity <= book.lowStockThreshold;
}

export function getLowStockBooks(): Book[] {
  return getCachedData().books.filter(isBookLowStock);
}

export function countLowStockBooks(): number {
  return getLowStockBooks().length;
}

export async function saveData(
  data?: AppData,
  options?: { silent?: boolean }
): Promise<void> {
  const payload = data ?? cache;
  if (!payload) throw new Error("Nothing to save");

  if (useApiBackend()) {
    cache = await apiFetch<AppData>("/api/data", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  } else {
    cache = payload;
    await window.bookPos.setData(payload);
  }

  if (!options?.silent) notifyDataChange();
}

/** On-hand quantity minus units already held in an open POS cart. */
export function getAvailableStock(bookId: string, reservedInCart = 0): number {
  const book = getCachedData().books.find((b) => b.id === bookId);
  if (!book) return 0;
  return Math.max(0, book.quantity - reservedInCart);
}

export function cartQtyForBook(cart: CartItem[], bookId: string): number {
  return cart.find((item) => item.bookId === bookId)?.quantity ?? 0;
}

/** Decrease stock when a sale completes. Returns false if any line is oversold. */
export function deductStockForSale(items: CartItem[]): boolean {
  const data = getCachedData();
  for (const item of items) {
    const book = data.books.find((b) => b.id === item.bookId);
    if (!book || book.quantity < item.quantity) return false;
  }
  const now = new Date().toISOString();
  for (const item of items) {
    const book = data.books.find((b) => b.id === item.bookId)!;
    book.quantity -= item.quantity;
    book.updatedAt = now;
  }
  return true;
}

/** Restore stock after refund. */
export function restoreStockForSale(items: CartItem[]): void {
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

export function generateId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function formatCurrency(amount: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount);
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleString();
}

export function todayStart(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export function isToday(iso: string): boolean {
  return new Date(iso) >= todayStart();
}
