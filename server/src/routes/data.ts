import { Router } from "express";
import { getAppData, replaceAppData } from "../services/data-service";
import { requireAuth } from "../middleware/auth";

export const dataRouter = Router();

dataRouter.use(requireAuth);

/** Full app snapshot — matches Electron `AppData` shape for easy client migration. */
dataRouter.get("/", async (_req, res, next) => {
  try {
    const data = await getAppData();
    res.json(data);
  } catch (err) {
    next(err);
  }
});

/** Replace entire dataset (sync from POS app). */
dataRouter.put("/", async (req, res, next) => {
  try {
    const data = await replaceAppData(req.body);
    res.json(data);
  } catch (err) {
    next(err);
  }
});
