import cors from "cors";
import express from "express";
import { ZodError } from "zod";

import { aiRouter } from "./routes/ai.routes.js";
import { cartRouter } from "./routes/cart.routes.js";
import { healthRouter } from "./routes/health.routes.js";
import { menuRouter } from "./routes/menu.routes.js";
import { orderRouter } from "./routes/order.routes.js";

export function createApp(): express.Express {
  const app = express();

  app.use(cors({ origin: true }));
  app.use(express.json({ limit: "1mb" }));

  app.use("/api/health", healthRouter);
  app.use("/api/menu", menuRouter);
  app.use("/api/ai", aiRouter);
  app.use("/api/cart", cartRouter);
  app.use("/api/orders", orderRouter);

  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      console.error(err);

      if (err instanceof ZodError) {
        return res.status(400).json({ error: "Validation failed", details: err.issues });
      }

      const message = err instanceof Error ? err.message : "Internal error";
      return res.status(500).json({ error: message });
    },
  );

  return app;
}
