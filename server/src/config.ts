import dotenv from "dotenv";

dotenv.config();

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const config = {
  port: parseInt(process.env.PORT ?? "3001", 10),
  mongoUri: required("MONGODB_URI", "mongodb://127.0.0.1:27017/book_management"),
  jwtSecret: required("JWT_SECRET", "dev-only-change-in-production"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "8h",
  corsOrigins: (process.env.CORS_ORIGIN ?? "*") // * required for Electron file:// origin
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
};
