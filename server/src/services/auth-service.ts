import jwt from "jsonwebtoken";
import { config } from "../config";
import { UserModel } from "../models";
import type { JwtPayload, SessionUser } from "../types";
import { verifyPassword } from "../utils/password";

export async function login(
  username: string,
  password: string
): Promise<{ ok: true; user: SessionUser; token: string } | { ok: false; error: string }> {
  const user = await UserModel.findOne({
    username: username.toLowerCase().trim(),
    active: true,
  }).lean();

  if (!user || !verifyPassword(password, user.passwordHash)) {
    return { ok: false, error: "Invalid username or password" };
  }

  const session: SessionUser = {
    id: user.id,
    username: user.username,
    fullName: user.fullName,
    role: user.role,
  };

  const token = jwt.sign(
    { sub: user.id, username: user.username, role: user.role } satisfies JwtPayload,
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn as jwt.SignOptions["expiresIn"] }
  );

  return { ok: true, user: session, token };
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, config.jwtSecret) as JwtPayload;
}
