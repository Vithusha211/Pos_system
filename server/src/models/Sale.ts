import mongoose, { Schema } from "mongoose";
import type { CartItem, Sale } from "../types";

const cartItemSchema = new Schema<CartItem>(
  {
    bookId: { type: String, required: true },
    title: { type: String, required: true },
    quantity: { type: Number, required: true },
    unitPrice: { type: Number, required: true },
  },
  { _id: false }
);

const saleSchema = new Schema<Sale>(
  {
    id: { type: String, required: true, unique: true, index: true },
    invoiceNumber: { type: String, required: true, unique: true },
    items: { type: [cartItemSchema], required: true },
    subtotal: { type: Number, required: true },
    discountPercent: { type: Number, required: true },
    discountAmount: { type: Number, required: true },
    taxPercent: { type: Number, required: true },
    taxAmount: { type: Number, required: true },
    total: { type: Number, required: true },
    customerId: { type: String },
    cashierId: { type: String, required: true },
    cashierName: { type: String, required: true },
    paymentMethod: { type: String, required: true, enum: ["cash", "card", "other"] },
    status: { type: String, required: true, enum: ["completed", "refunded", "partial_refund"] },
    createdAt: { type: String, required: true },
    refundedAt: { type: String },
  },
  { versionKey: false }
);

export const SaleModel = mongoose.model<Sale>("Sale", saleSchema);
