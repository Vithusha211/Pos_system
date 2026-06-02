import { app } from "electron";
import * as fs from "fs";
import * as path from "path";
import * as crypto from "crypto";
import type { AppData, AppSettings } from "../shared/types";
import { DEFAULT_PAGE_ACCESS, normalizePageAccess } from "../shared/page-access";

const DATA_FILE = "book-pos-data.json";

function defaultSettings(): AppSettings {
  return {
    storeName: "Book Haven Store",
    taxPercent: 8,
    currency: "USD",
    lowStockDefault: 5,
    pageAccess: { ...DEFAULT_PAGE_ACCESS },
  };
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const attempt = crypto.scryptSync(password, salt, 64).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(attempt, "hex"));
}

function defaultCategories(now: string): AppData["categories"] {
  return [
    { id: "cat1", name: "Fiction", description: "Novels and literary fiction", createdAt: now },
    { id: "cat2", name: "Technology", description: "Programming and tech books", createdAt: now },
    { id: "cat3", name: "Non-Fiction", description: "History, science, and general non-fiction", createdAt: now },
    { id: "cat4", name: "Children", description: "Books for young readers", createdAt: now },
    { id: "cat5", name: "comedy", description: "Humor and comedy books", createdAt: now },
  ];
}

function normalizeData(data: AppData): AppData {
  if (!Array.isArray(data.categories)) {
    const names = new Set<string>();
    for (const book of data.books ?? []) {
      if (book.category?.trim()) names.add(book.category.trim());
    }
    const now = new Date().toISOString();
    data.categories =
      names.size > 0
        ? [...names].sort().map((name, index) => ({
            id: `cat_migrated_${index}`,
            name,
            description: "",
            createdAt: now,
          }))
        : defaultCategories(now);
  }
  if (!Array.isArray(data.customers)) {
    data.customers = [];
  }
  for (const customer of data.customers) {
    if (customer.postalCode === undefined) customer.postalCode = "";
  }
  if (!data.settings) {
    data.settings = defaultSettings();
  }
  data.settings.pageAccess = normalizePageAccess(
    data.settings.pageAccess ?? DEFAULT_PAGE_ACCESS
  );
  return data;
}

function seedData(): AppData {
  const now = new Date().toISOString();
  const mkUser = (
    id: string,
    username: string,
    password: string,
    fullName: string,
    role: AppData["users"][0]["role"]
  ) => ({
    id,
    username,
    passwordHash: hashPassword(password),
    fullName,
    role,
    active: true,
    createdAt: now,
  });

  return {
    users: [
      mkUser("u1", "admin", "admin123", "Store Owner", "administrator"),
      mkUser("u2", "cashier", "cashier123", "Jane Cashier", "cashier"),
      mkUser("u3", "manager", "manager123", "Mike Manager", "manager"),
      mkUser("u4", "inventory", "inventory123", "Ivy Stock", "inventory"),
    ],
    books: [
      {
        id: "b1",
        title: "The Great Gatsby",
        author: "F. Scott Fitzgerald",
        category: "Fiction",
        price: 1200,
        quantity: 37,
        isbn: "9780743273565",
        publisher: "Scribner",
        lowStockThreshold: 5,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "b2",
        title: "Clean Code",
        author: "Robert C. Martin",
        category: "Technology",
        price: 3900,
        quantity: 10,
        isbn: "9780132350884",
        publisher: "Prentice Hall",
        lowStockThreshold: 5,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "b3",
        title: "Sapiens",
        author: "Yuval Noah Harari",
        category: "Non-Fiction",
        price: 1800,
        quantity: 20,
        isbn: "9780062316097",
        publisher: "Harper",
        lowStockThreshold: 5,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "b4",
        title: "Harry Potter",
        author: "J.K. Rowling",
        category: "Fiction",
        price: 2500,
        quantity: 47,
        isbn: "978-3-16-148410-0",
        publisher: "Penguin Books",
        lowStockThreshold: 5,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "b5",
        title: "Diary of a Wimpy Kid",
        author: "Jeff Kinney",
        category: "comedy",
        price: 1200,
        quantity: 4,
        isbn: "978-3-16-148410-1",
        publisher: "Jeff Kinney",
        lowStockThreshold: 5,
        createdAt: now,
        updatedAt: now,
      },
    ],
    categories: defaultCategories(now),
    customers: [
      {
        id: "c1",
        name: "Alice Reader",
        email: "alice@email.com",
        phone: "+15550101",
        postalCode: "10001",
        address: "123 Main St",
        loyaltyPoints: 120,
        createdAt: now,
      },
    ],
    suppliers: [
      {
        id: "s1",
        name: "Global Book Distributors",
        contactPerson: "Tom Supplier",
        email: "orders@globalbooks.com",
        phone: "+15559000",
        postalCode: "10005",
        address: "500 Warehouse Rd",
        createdAt: now,
      },
    ],
    supplierOrders: [],
    sales: [],
    settings: defaultSettings(),
    meta: { initialized: true },
  };
}

export class LocalDataStore {
  private filePath: string;
  private cache: AppData | null = null;

  constructor() {
    const userData = app.getPath("userData");
    this.filePath = path.join(userData, DATA_FILE);
  }

  getFilePath(): string {
    return this.filePath;
  }

  load(): AppData {
    if (this.cache) return this.cache;
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, "utf-8");
        this.cache = normalizeData(JSON.parse(raw) as AppData);
        return this.cache;
      }
    } catch {
      /* fall through to seed */
    }
    this.cache = seedData();
    this.save();
    return this.cache;
  }

  save(): void {
    if (!this.cache) return;
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    fs.writeFileSync(this.filePath, JSON.stringify(this.cache, null, 2), "utf-8");
  }

  getData(): AppData {
    return this.load();
  }

  setData(data: AppData): void {
    this.cache = data;
    this.save();
  }

  reset(): AppData {
    this.cache = seedData();
    this.save();
    return this.cache;
  }

  exportBackup(): string {
    return JSON.stringify(this.load(), null, 2);
  }

  importBackup(json: string): AppData {
    const parsed = JSON.parse(json) as AppData;
    this.cache = normalizeData(parsed);
    this.cache.meta = { ...parsed.meta, lastBackup: new Date().toISOString() };
    this.save();
    return this.cache;
  }

  static hashPassword(password: string): string {
    return hashPassword(password);
  }
}
