import mongoose, { Schema } from "mongoose";

const META_KEY = "app";

export interface MetaDocument {
  key: string;
  initialized: boolean;
  lastBackup?: string;
}

const metaSchema = new Schema<MetaDocument>(
  {
    key: { type: String, required: true, unique: true, default: META_KEY },
    initialized: { type: Boolean, default: false },
    lastBackup: { type: String },
  },
  { versionKey: false }
);

export const MetaModel = mongoose.model<MetaDocument>("Meta", metaSchema);
export const META_DOC_KEY = META_KEY;
