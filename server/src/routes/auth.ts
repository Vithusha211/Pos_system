import { Router } from "express";
import { UserModel } from "../models";
import { login } from "../services/auth-service";
import { requireAuth, type AuthRequest } from "../middleware/auth";
import { hashPassword } from "../utils/password";

export const authRouter = Router();

authRouter.post("/login", async (req, res, next) => {
  try {
    const { username, password } = req.body as { username?: string; password?: string };
    if (!username?.trim() || !password) {
      res.status(400).json({ ok: false, error: "Username and password are required" });
      return;
    }
    const result = await login(username, password);
    if (!result.ok) {
      res.status(401).json(result);
      return;
    }
    res.json({ ok: true, user: result.user, token: result.token });
  } catch (err) {
    next(err);
  }
});

authRouter.get("/me", requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const user = await UserModel.findOne({ id: req.auth!.sub, active: true }).lean();
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    res.json({
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      role: user.role,
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post("/hash-password", requireAuth, async (req, res) => {
  const { password } = req.body as { password?: string };
  if (!password) {
    res.status(400).json({ error: "Password is required" });
    return;
  }
  res.json({ hash: hashPassword(password) });
});
