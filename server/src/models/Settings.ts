import mongoose, { Schema } from "mongoose";
import type { AppSettings } from "../types";

const SETTINGS_KEY = "app";

export interface SettingsDocument extends AppSettings {
  key: string;
}

const settingsSchema = new Schema<SettingsDocument>(
  {
    key: { type: String, required: true, unique: true, default: SETTINGS_KEY },
    storeName: { type: String, required: true },
    taxPercent: { type: Number, required: true },
    currency: { type: String, required: true },
    lowStockDefault: { type: Number, required: true },
    pageAccess: { type: Schema.Types.Mixed, default: undefined },
  },
  { versionKey: false }
);

export const SettingsModel = mongoose.model<SettingsDocument>("Settings", settingsSchema);
export const SETTINGS_DOC_KEY = SETTINGS_KEY;
