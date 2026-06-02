import mongoose, { Schema } from "mongoose";
import type { Supplier } from "../types";

const supplierSchema = new Schema<Supplier>(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    contactPerson: { type: String, default: "" },
    email: { type: String, default: "" },
    phone: { type: String, default: "" },
    postalCode: { type: String, default: "" },
    address: { type: String, default: "" },
    createdAt: { type: String, required: true },
  },
  { versionKey: false }
);

export const SupplierModel = mongoose.model<Supplier>("Supplier", supplierSchema);
