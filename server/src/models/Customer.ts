import mongoose, { Schema } from "mongoose";
import type { Customer } from "../types";

const customerSchema = new Schema<Customer>(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    email: { type: String, default: "" },
    phone: { type: String, default: "" },
    postalCode: { type: String, default: "" },
    address: { type: String, default: "" },
    loyaltyPoints: { type: Number, default: 0 },
    createdAt: { type: String, required: true },
  },
  { versionKey: false }
);

export const CustomerModel = mongoose.model<Customer>("Customer", customerSchema);
