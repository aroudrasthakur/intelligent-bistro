import cors from "cors";
import express from "express";
import { ZodError } from "zod";

import { aiRouter } from "./routes/ai.routes.js";
import { assistantRouter } from "./routes/assistant.routes.js";
import { authRouter } from "./routes/auth.routes.js";
import { cartRouter } from "./routes/cart.routes.js";
import { healthRouter } from "./routes/health.routes.js";
import { menuRouter } from "./routes/menu.routes.js";
import { orderRouter } from "./routes/order.routes.js";
import { restaurantsRouter } from "./routes/restaurants.routes.js";
import { viridoRouter } from "./routes/virido.routes.js";

export function createApp(): express.Express {
  const app = express();

  app.use(cors({ origin: true }));
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: false }));

  app.use("/api/auth", authRouter);
  app.use("/api/health", healthRouter);
  app.use("/api/menu", menuRouter);
  app.use("/api/restaurants", restaurantsRouter);
  app.use("/api/assistant", assistantRouter);
  app.use("/api/ai", aiRouter);
  app.use("/api/virido", viridoRouter);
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

      const status = (err instanceof Error && "status" in err && typeof (err as { status: unknown }).status === "number")
        ? (err as { status: number }).status
        : 500;
      const message = err instanceof Error ? err.message : "Internal error";
      return res.status(status).json({ error: message });
    },
  );

  return app;
}
