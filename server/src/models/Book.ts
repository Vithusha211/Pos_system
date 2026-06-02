import mongoose, { Schema } from "mongoose";
import type { Book } from "../types";

const bookSchema = new Schema<Book>(
  {
    id: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    author: { type: String, required: true },
    category: { type: String, required: true },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true, default: 0 },
    isbn: { type: String, default: "" },
    publisher: { type: String, default: "" },
    imagePath: { type: String },
    lowStockThreshold: { type: Number, required: true },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false }
);

export const BookModel = mongoose.model<Book>("Book", bookSchema);
