import { Router } from "express";
import {
  BookModel,
  CategoryModel,
  CustomerModel,
  SupplierModel,
  SupplierOrderModel,
  UserModel,
} from "../models";
import { authRouter } from "./auth";
import { dataRouter } from "./data";
import { createCrudRouter } from "./crud";
import { salesRouter } from "./sales";
import { settingsRouter } from "./settings";
import { bookCoversRouter } from "./book-covers";

export const apiRouter = Router();

apiRouter.use("/auth", authRouter);
apiRouter.use("/data", dataRouter);
apiRouter.use("/users", createCrudRouter(UserModel, { idPrefix: "u" }));
apiRouter.use("/books", bookCoversRouter);
apiRouter.use("/books", createCrudRouter(BookModel, { idPrefix: "b" }));
apiRouter.use("/categories", createCrudRouter(CategoryModel, { idPrefix: "cat" }));
apiRouter.use("/customers", createCrudRouter(CustomerModel, { idPrefix: "c" }));
apiRouter.use("/suppliers", createCrudRouter(SupplierModel, { idPrefix: "s" }));
apiRouter.use(
  "/supplier-orders",
  createCrudRouter(SupplierOrderModel, { idPrefix: "po" })
);
apiRouter.use("/sales", salesRouter);
apiRouter.use("/settings", settingsRouter);
