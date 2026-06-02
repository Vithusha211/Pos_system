import {
  BookModel,
  CategoryModel,
  CustomerModel,
  MetaModel,
  META_DOC_KEY,
  SaleModel,
  SettingsModel,
  SETTINGS_DOC_KEY,
  SupplierModel,
  SupplierOrderModel,
  UserModel,
} from "../models";
import type { AppData, AppSettings, CartItem } from "../types";
import { DEFAULT_PAGE_ACCESS, settingsFromDoc } from "../page-access";

function defaultSettings(): AppSettings {
  return {
    storeName: "Book Haven Store",
    taxPercent: 8,
    currency: "USD",
    lowStockDefault: 5,
    pageAccess: { ...DEFAULT_PAGE_ACCESS },
  };
}

export async function getAppData(): Promise<AppData> {
  const [
    users,
    books,
    categories,
    customers,
    suppliers,
    supplierOrders,
    sales,
    settingsDoc,
    metaDoc,
  ] = await Promise.all([
    UserModel.find().lean(),
    BookModel.find().lean(),
    CategoryModel.find().lean(),
    CustomerModel.find().lean(),
    SupplierModel.find().lean(),
    SupplierOrderModel.find().lean(),
    SaleModel.find().lean(),
    SettingsModel.findOne({ key: SETTINGS_DOC_KEY }).lean(),
    MetaModel.findOne({ key: META_DOC_KEY }).lean(),
  ]);

  const settings = settingsDoc ? settingsFromDoc(settingsDoc) : defaultSettings();

  return {
    users: users.map(stripMongo),
    books: books.map(stripMongo),
    categories: categories.map(stripMongo),
    customers: customers.map(stripMongo),
    suppliers: suppliers.map(stripMongo),
    supplierOrders: supplierOrders.map(stripMongo),
    sales: sales.map(stripMongo),
    settings,
    meta: {
      initialized: metaDoc?.initialized ?? false,
      lastBackup: metaDoc?.lastBackup,
    },
  };
}

function stripMongo<T extends Record<string, unknown>>(doc: T): Omit<T, "_id" | "key"> {
  const { _id, key, ...rest } = doc as T & { _id?: unknown; key?: unknown };
  return rest as Omit<T, "_id" | "key">;
}

export async function replaceAppData(data: AppData): Promise<AppData> {
  await Promise.all([
    UserModel.deleteMany({}),
    BookModel.deleteMany({}),
    CategoryModel.deleteMany({}),
    CustomerModel.deleteMany({}),
    SupplierModel.deleteMany({}),
    SupplierOrderModel.deleteMany({}),
    SaleModel.deleteMany({}),
  ]);

  if (data.users.length) await UserModel.insertMany(data.users);
  if (data.books.length) await BookModel.insertMany(data.books);
  if (data.categories.length) await CategoryModel.insertMany(data.categories);
  if (data.customers.length) await CustomerModel.insertMany(data.customers);
  if (data.suppliers.length) await SupplierModel.insertMany(data.suppliers);
  if (data.supplierOrders.length) await SupplierOrderModel.insertMany(data.supplierOrders);
  if (data.sales.length) await SaleModel.insertMany(data.sales);

  await SettingsModel.findOneAndUpdate(
    { key: SETTINGS_DOC_KEY },
    { key: SETTINGS_DOC_KEY, ...data.settings },
    { upsert: true, new: true }
  );

  await MetaModel.findOneAndUpdate(
    { key: META_DOC_KEY },
    {
      key: META_DOC_KEY,
      initialized: data.meta.initialized,
      lastBackup: data.meta.lastBackup ?? new Date().toISOString(),
    },
    { upsert: true, new: true }
  );

  return getAppData();
}

export async function deductStockForSale(items: CartItem[]): Promise<boolean> {
  const session = await BookModel.startSession();
  try {
    session.startTransaction();
    for (const item of items) {
      const book = await BookModel.findOne({ id: item.bookId }).session(session);
      if (!book || book.quantity < item.quantity) {
        await session.abortTransaction();
        return false;
      }
    }
    const now = new Date().toISOString();
    for (const item of items) {
      await BookModel.updateOne(
        { id: item.bookId },
        { $inc: { quantity: -item.quantity }, $set: { updatedAt: now } },
        { session }
      );
    }
    await session.commitTransaction();
    return true;
  } catch {
    await session.abortTransaction();
    return false;
  } finally {
    session.endSession();
  }
}

export async function restoreStockForSale(items: CartItem[]): Promise<void> {
  const now = new Date().toISOString();
  for (const item of items) {
    await BookModel.updateOne(
      { id: item.bookId },
      { $inc: { quantity: item.quantity }, $set: { updatedAt: now } }
    );
  }
}

export async function ensureSettings(): Promise<AppSettings> {
  const existing = await SettingsModel.findOne({ key: SETTINGS_DOC_KEY }).lean();
  if (existing) {
    return settingsFromDoc(existing);
  }
  const defaults = defaultSettings();
  await SettingsModel.create({ key: SETTINGS_DOC_KEY, ...defaults });
  return defaults;
}
