import { Router, type IRouter } from "express";
import { getFullMenuJson } from "../services/menu.service.js";

export const menuRouter: IRouter = Router();

menuRouter.get("/", async (_req, res, next) => {
  try {
    const payload = await getFullMenuJson();
    res.json(payload);
  } catch (e) {
    next(e);
  }
});
