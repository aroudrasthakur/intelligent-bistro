import { Router, type IRouter } from "express";
import { CartValidateBodySchema } from "@intelligent-bistro/shared";
import { validateCartAgainstMenu } from "../services/cart.validation.js";

export const cartRouter: IRouter = Router();

cartRouter.post("/validate", async (req, res, next) => {
  try {
    const { cart } = CartValidateBodySchema.parse(req.body);
    const validation = await validateCartAgainstMenu(cart);
    res.json(validation);
  } catch (e) {
    next(e);
  }
});
