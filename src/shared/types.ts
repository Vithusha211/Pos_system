export type UserRole = "administrator" | "cashier" | "manager" | "inventory";

export interface User {
  id: string;
  username: string;
  passwordHash: string;
  fullName: string;
  role: UserRole;
  active: boolean;
  createdAt: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  category: string;
  price: number;
  quantity: number;
  isbn: string;
  publisher: string;
  imagePath?: string;
  lowStockThreshold: number;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  createdAt: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  postalCode: string;
  address: string;
  loyaltyPoints: number;
  createdAt: string;
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
  postalCode: string;
  address: string;
  createdAt: string;
}

export interface SupplierOrder {
  id: string;
  supplierId: string;
  bookId: string;
  quantity: number;
  status: "pending" | "delivered" | "cancelled";
  orderDate: string;
  deliveryDate?: string;
  notes: string;
}

export interface CartItem {
  bookId: string;
  title: string;
  quantity: number;
  unitPrice: number;
}

export interface Sale {
  id: string;
  invoiceNumber: string;
  items: CartItem[];
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  taxPercent: number;
  taxAmount: number;
  total: number;
  customerId?: string;
  cashierId: string;
  cashierName: string;
  paymentMethod: "cash" | "card" | "other";
  status: "completed" | "refunded" | "partial_refund";
  createdAt: string;
  refundedAt?: string;
}

export interface AppData {
  users: User[];
  books: Book[];
  categories: Category[];
  customers: Customer[];
  suppliers: Supplier[];
  supplierOrders: SupplierOrder[];
  sales: Sale[];
  settings: AppSettings;
  meta: { initialized: boolean; lastBackup?: string };
}

export interface AppSettings {
  storeName: string;
  taxPercent: number;
  currency: string;
  lowStockDefault: number;
  /** Which roles can open each app page (admin always retains Settings & Users). */
  pageAccess?: Record<string, UserRole[]>;
}

export type StorageKey = keyof Omit<AppData, "meta">;

export interface SessionUser {
  id: string;
  username: string;
  fullName: string;
  role: UserRole;
}
