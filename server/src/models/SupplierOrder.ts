import mongoose, { Schema } from "mongoose";
import type { SupplierOrder } from "../types";

const supplierOrderSchema = new Schema<SupplierOrder>(
  {
    id: { type: String, required: true, unique: true, index: true },
    supplierId: { type: String, required: true, index: true },
    bookId: { type: String, required: true, index: true },
    quantity: { type: Number, required: true },
    status: { type: String, required: true, enum: ["pending", "delivered", "cancelled"] },
    orderDate: { type: String, required: true },
    deliveryDate: { type: String },
    notes: { type: String, default: "" },
  },
  { versionKey: false }
);

export const SupplierOrderModel = mongoose.model<SupplierOrder>(
  "SupplierOrder",
  supplierOrderSchema
);
