import { Router, type IRouter } from "express";
import { AssistantRecommendBodySchema } from "@virido/shared";

import { recommendRestaurants } from "../services/assistant-recommend.service.js";

export const assistantRouter: IRouter = Router();

assistantRouter.post("/recommend", async (req, res, next) => {
  try {
    const body = AssistantRecommendBodySchema.parse(req.body);
    res.json(recommendRestaurants(body));
  } catch (err) {
    next(err);
  }
});
