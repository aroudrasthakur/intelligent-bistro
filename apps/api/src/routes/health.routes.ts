import { Router, type IRouter } from "express";

export const healthRouter: IRouter = Router();

healthRouter.get("/", (_req, res) => {
  const hasKey = Boolean(process.env.OPENAI_API_KEY?.trim());
  res.json({
    status: "ok",
    parser: hasKey ? "openai" : "fallback",
  });
});
