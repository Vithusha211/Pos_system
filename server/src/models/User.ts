import mongoose, { Schema } from "mongoose";
import type { User, UserRole } from "../types";

const userSchema = new Schema<User>(
  {
    id: { type: String, required: true, unique: true, index: true },
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    fullName: { type: String, required: true },
    role: {
      type: String,
      required: true,
      enum: ["administrator", "cashier", "manager", "inventory"] satisfies UserRole[],
    },
    active: { type: Boolean, default: true },
    createdAt: { type: String, required: true },
  },
  { versionKey: false }
);

export const UserModel = mongoose.model<User>("User", userSchema);
