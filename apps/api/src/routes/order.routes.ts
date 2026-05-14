import { Router, type IRouter } from "express";
import { OrdersBodySchema } from "@intelligent-bistro/shared";
import { fakerOrder } from "../services/order.service.js";

export const orderRouter: IRouter = Router();

orderRouter.post("/", async (req, res, next) => {
  try {
    const { cart } = OrdersBodySchema.parse(req.body);
    const order = fakerOrder(cart);
    res.json(order);
  } catch (e) {
    next(e);
  }
});
