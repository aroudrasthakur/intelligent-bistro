import { type Router, Router as ExpressRouter } from "express";
import {
  LoginBodySchema,
  ProfileUpdateBodySchema,
  RefreshBodySchema,
  RegisterBodySchema,
} from "@virido/shared";
import {
  authUserFromRow,
  login,
  logout,
  refresh,
  register,
  updateProfileDelivery,
} from "../services/auth.service.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { prisma } from "../prisma/client.js";

export const authRouter: Router = ExpressRouter();

authRouter.post("/register", async (req, res, next) => {
  try {
    const { name, email, password } = RegisterBodySchema.parse(req.body);
    const result = await register(name, email, password);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

authRouter.post("/login", async (req, res, next) => {
  try {
    const { email, password } = LoginBodySchema.parse(req.body);
    const result = await login(email, password);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

authRouter.post("/refresh", async (req, res, next) => {
  try {
    const { refreshToken } = RefreshBodySchema.parse(req.body);
    const result = await refresh(refreshToken);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

authRouter.post("/logout", async (req, res, next) => {
  try {
    const { refreshToken } = RefreshBodySchema.parse(req.body);
    await logout(refreshToken);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

authRouter.get("/me", requireAuth, async (req, res, next) => {
  try {
    const userId = req.user?.id?.trim();
    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const row = await prisma.user.findUnique({ where: { id: userId } });
    if (!row) {
      res.status(401).json({ error: "User not found" });
      return;
    }
    res.json({ user: authUserFromRow(row) });
  } catch (err) {
    next(err);
  }
});

authRouter.patch("/profile", requireAuth, async (req, res, next) => {
  try {
    const body = ProfileUpdateBodySchema.parse(req.body);
    const userId = req.user?.id?.trim();
    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const out = await updateProfileDelivery(userId, body);
    res.json(out);
  } catch (err) {
    next(err);
  }
});
