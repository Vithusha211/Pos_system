"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.LocalDataStore = void 0;
exports.verifyPassword = verifyPassword;
const electron_1 = require("electron");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const crypto = __importStar(require("crypto"));
const DATA_FILE = "book-pos-data.json";
function defaultSettings() {
    return {
        storeName: "Book Haven Store",
        taxPercent: 8,
        currency: "USD",
        lowStockDefault: 5,
    };
}
function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString("hex");
    const hash = crypto.scryptSync(password, salt, 64).toString("hex");
    return `${salt}:${hash}`;
}
function verifyPassword(password, stored) {
    const [salt, hash] = stored.split(":");
    if (!salt || !hash)
        return false;
    const attempt = crypto.scryptSync(password, salt, 64).toString("hex");
    return crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(attempt, "hex"));
}
function defaultCategories(now) {
    return [
        { id: "cat1", name: "Fiction", description: "Novels and literary fiction", createdAt: now },
        { id: "cat2", name: "Technology", description: "Programming and tech books", createdAt: now },
        { id: "cat3", name: "Non-Fiction", description: "History, science, and general non-fiction", createdAt: now },
        { id: "cat4", name: "Children", description: "Books for young readers", createdAt: now },
    ];
}
function normalizeData(data) {
    if (!Array.isArray(data.categories)) {
        const names = new Set();
        for (const book of data.books ?? []) {
            if (book.category?.trim())
                names.add(book.category.trim());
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
        if (customer.postalCode === undefined)
            customer.postalCode = "";
    }
    return data;
}
function seedData() {
    const now = new Date().toISOString();
    const mkUser = (id, username, password, fullName, role) => ({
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
                price: 12.99,
                quantity: 25,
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
                price: 39.99,
                quantity: 8,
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
                price: 18.5,
                quantity: 3,
                isbn: "9780062316097",
                publisher: "Harper",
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
class LocalDataStore {
    filePath;
    cache = null;
    constructor() {
        const userData = electron_1.app.getPath("userData");
        this.filePath = path.join(userData, DATA_FILE);
    }
    getFilePath() {
        return this.filePath;
    }
    load() {
        if (this.cache)
            return this.cache;
        try {
            if (fs.existsSync(this.filePath)) {
                const raw = fs.readFileSync(this.filePath, "utf-8");
                this.cache = normalizeData(JSON.parse(raw));
                return this.cache;
            }
        }
        catch {
            /* fall through to seed */
        }
        this.cache = seedData();
        this.save();
        return this.cache;
    }
    save() {
        if (!this.cache)
            return;
        fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
        fs.writeFileSync(this.filePath, JSON.stringify(this.cache, null, 2), "utf-8");
    }
    getData() {
        return this.load();
    }
    setData(data) {
        this.cache = data;
        this.save();
    }
    reset() {
        this.cache = seedData();
        this.save();
        return this.cache;
    }
    exportBackup() {
        return JSON.stringify(this.load(), null, 2);
    }
    importBackup(json) {
        const parsed = JSON.parse(json);
        this.cache = normalizeData(parsed);
        this.cache.meta = { ...parsed.meta, lastBackup: new Date().toISOString() };
        this.save();
        return this.cache;
    }
    static hashPassword(password) {
        return hashPassword(password);
    }
}
exports.LocalDataStore = LocalDataStore;
