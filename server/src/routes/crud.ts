import { Router } from "express";
import type { Model } from "mongoose";
import { requireAuth } from "../middleware/auth";

type DocWithId = { id: string };

export function createCrudRouter<T extends DocWithId>(
  model: Model<T>,
  options?: { idPrefix?: string }
): Router {
  const router = Router();
  router.use(requireAuth);

  router.get("/", async (_req, res, next) => {
    try {
      const items = await model.find().lean();
      res.json(items.map(({ _id, ...rest }) => rest));
    } catch (err) {
      next(err);
    }
  });

  router.get("/:id", async (req, res, next) => {
    try {
      const item = await model.findOne({ id: req.params.id }).lean();
      if (!item) {
        res.status(404).json({ error: "Not found" });
        return;
      }
      const { _id, ...rest } = item as T & { _id: unknown };
      res.json(rest);
    } catch (err) {
      next(err);
    }
  });

  router.post("/", async (req, res, next) => {
    try {
      const body = req.body as T;
      if (!body.id && options?.idPrefix) {
        body.id = `${options.idPrefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      }
      const created = await model.create(body);
      const obj = created.toObject();
      const { _id, ...rest } = obj as T & { _id: unknown };
      res.status(201).json(rest);
    } catch (err) {
      next(err);
    }
  });

  router.put("/:id", async (req, res, next) => {
    try {
      const updated = await model
        .findOneAndUpdate({ id: req.params.id }, req.body, { new: true, runValidators: true })
        .lean();
      if (!updated) {
        res.status(404).json({ error: "Not found" });
        return;
      }
      const { _id, ...rest } = updated as T & { _id: unknown };
      res.json(rest);
    } catch (err) {
      next(err);
    }
  });

  router.delete("/:id", async (req, res, next) => {
    try {
      const deleted = await model.findOneAndDelete({ id: req.params.id });
      if (!deleted) {
        res.status(404).json({ error: "Not found" });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
