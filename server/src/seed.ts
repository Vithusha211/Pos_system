import { connectDb, disconnectDb } from "./db";
import {
  BookModel,
  CategoryModel,
  CustomerModel,
  MetaModel,
  META_DOC_KEY,
  SettingsModel,
  SETTINGS_DOC_KEY,
  SupplierModel,
  UserModel,
} from "./models";
import type { AppData } from "./types";
import { hashPassword } from "./utils/password";
import { getSeedBooks, getSeedCategories } from "./seed-books";

function buildSeedData(): AppData {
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
    books: getSeedBooks(now),
    categories: getSeedCategories(now),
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
    settings: {
      storeName: "Book Haven Store",
      taxPercent: 8,
      currency: "LRK",
      lowStockDefault: 5,
      pageAccess: {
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
      },
    },
    meta: { initialized: true },
  };
}

async function seed(): Promise<void> {
  await connectDb();

  const userCount = await UserModel.countDocuments();
  if (userCount > 0) {
    console.log("Database already has data — skipping seed.");
    await disconnectDb();
    return;
  }

  const data = buildSeedData();

  await UserModel.insertMany(data.users);
  await BookModel.insertMany(data.books);
  await CategoryModel.insertMany(data.categories);
  await CustomerModel.insertMany(data.customers);
  await SupplierModel.insertMany(data.suppliers);
  await SettingsModel.create({ key: SETTINGS_DOC_KEY, ...data.settings });
  await MetaModel.create({ key: META_DOC_KEY, ...data.meta });

  console.log("Database seeded with demo users, books, and settings.");
  console.log("Demo login: admin / admin123");
  await disconnectDb();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
