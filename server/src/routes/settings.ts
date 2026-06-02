import { Router } from "express";
import { SettingsModel, SETTINGS_DOC_KEY } from "../models";
import { requireAuth, requireRoles } from "../middleware/auth";
import { ensureSettings } from "../services/data-service";
import { settingsFromDoc } from "../page-access";

export const settingsRouter = Router();

settingsRouter.use(requireAuth);

settingsRouter.get("/", async (_req, res, next) => {
  try {
    const settings = await ensureSettings();
    res.json(settings);
  } catch (err) {
    next(err);
  }
});

settingsRouter.patch("/", requireRoles("administrator"), async (req, res, next) => {
  try {
    const updated = await SettingsModel.findOneAndUpdate(
      { key: SETTINGS_DOC_KEY },
      { $set: req.body },
      { new: true, upsert: true, runValidators: true }
    ).lean();
    if (!updated) {
      res.status(500).json({ error: "Failed to update settings" });
      return;
    }
    res.json(settingsFromDoc(updated));
  } catch (err) {
    next(err);
  }
});
