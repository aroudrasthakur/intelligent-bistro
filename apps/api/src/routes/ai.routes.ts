import { Router, type IRouter } from "express";
import { ParseOrderBodySchema } from "@intelligent-bistro/shared";
import { parseOrder } from "../services/ai/parseOrder.js";

export const aiRouter: IRouter = Router();

aiRouter.post("/parse-order", async (req, res, next) => {
  try {
    const body = ParseOrderBodySchema.parse(req.body);
    const result = await parseOrder(body);
    res.json(result);
  } catch (e) {
    next(e);
  }
});
