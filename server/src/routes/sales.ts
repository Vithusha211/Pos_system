import { Router } from "express";
import { SaleModel } from "../models";
import { deductStockForSale, restoreStockForSale } from "../services/data-service";
import { requireAuth } from "../middleware/auth";
import type { CartItem, Sale } from "../types";
import { generateId } from "../utils/id";

export const salesRouter = Router();
salesRouter.use(requireAuth);

salesRouter.get("/", async (_req, res, next) => {
  try {
    const sales = await SaleModel.find().sort({ createdAt: -1 }).lean();
    res.json(sales.map(({ _id, ...rest }) => rest));
  } catch (err) {
    next(err);
  }
});

salesRouter.get("/:id", async (req, res, next) => {
  try {
    const sale = await SaleModel.findOne({ id: req.params.id }).lean();
    if (!sale) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    const { _id, ...rest } = sale;
    res.json(rest);
  } catch (err) {
    next(err);
  }
});

/** Create sale and deduct stock atomically. */
salesRouter.post("/", async (req, res, next) => {
  try {
    const body = req.body as Omit<Sale, "id"> & { id?: string };
    const items = body.items as CartItem[];
    if (!items?.length) {
      res.status(400).json({ error: "Sale must include at least one item" });
      return;
    }

    const ok = await deductStockForSale(items);
    if (!ok) {
      res.status(409).json({ error: "Insufficient stock for one or more items" });
      return;
    }

    const sale: Sale = {
      ...body,
      id: body.id ?? generateId("sale"),
      status: body.status ?? "completed",
    };

    const created = await SaleModel.create(sale);
    const obj = created.toObject();
    const { _id, ...rest } = obj;
    res.status(201).json(rest);
  } catch (err) {
    next(err);
  }
});

/** Refund sale and restore stock. */
salesRouter.post("/:id/refund", async (req, res, next) => {
  try {
    const sale = await SaleModel.findOne({ id: req.params.id });
    if (!sale) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    if (sale.status === "refunded") {
      res.status(400).json({ error: "Sale already refunded" });
      return;
    }

    await restoreStockForSale(sale.items);
    sale.status = "refunded";
    sale.refundedAt = new Date().toISOString();
    await sale.save();

    const obj = sale.toObject();
    const { _id, ...rest } = obj;
    res.json(rest);
  } catch (err) {
    next(err);
  }
});

salesRouter.put("/:id", async (req, res, next) => {
  try {
    const updated = await SaleModel.findOneAndUpdate(
      { id: req.params.id },
      req.body,
      { new: true, runValidators: true }
    ).lean();
    if (!updated) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    const { _id, ...rest } = updated;
    res.json(rest);
  } catch (err) {
    next(err);
  }
});
