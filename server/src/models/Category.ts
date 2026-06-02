import mongoose, { Schema } from "mongoose";
import type { Category } from "../types";

const categorySchema = new Schema<Category>(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, unique: true, trim: true },
    description: { type: String, default: "" },
    createdAt: { type: String, required: true },
  },
  { versionKey: false }
);

export const CategoryModel = mongoose.model<Category>("Category", categorySchema);
