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
import { hashPassword } from "./utils/password";
import { getSeedBooks, getSeedCategories } from "./seed-books";

/** Seed demo data on first run when the database is empty. */
export async function seed(): Promise<void> {
  const count = await UserModel.countDocuments();
  if (count > 0) return;

  const now = new Date().toISOString();
  const mkUser = (
    id: string,
    username: string,
    password: string,
    fullName: string,
    role: "administrator" | "cashier" | "manager" | "inventory"
  ) => ({
    id,
    username,
    passwordHash: hashPassword(password),
    fullName,
    role,
    active: true,
    createdAt: now,
  });

  await UserModel.insertMany([
    mkUser("u1", "admin", "admin123", "Store Owner", "administrator"),
    mkUser("u2", "cashier", "cashier123", "Jane Cashier", "cashier"),
    mkUser("u3", "manager", "manager123", "Mike Manager", "manager"),
    mkUser("u4", "inventory", "inventory123", "Ivy Stock", "inventory"),
  ]);

  await CategoryModel.insertMany(getSeedCategories(now));
  await BookModel.insertMany(getSeedBooks(now));

  await CustomerModel.insertMany([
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
  ]);

  await SupplierModel.insertMany([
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
  ]);

  await SettingsModel.create({
    key: SETTINGS_DOC_KEY,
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
  });

  await MetaModel.create({ key: META_DOC_KEY, initialized: true });

  console.log("Empty database — seeded demo data (admin / admin123).");
}
