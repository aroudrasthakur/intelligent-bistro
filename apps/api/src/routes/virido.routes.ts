import { Router, type IRouter } from "express";
import type { AuthUser } from "@virido/shared";
import { ViridoRequestSchema } from "@virido/shared";

import { authUserFromRow, verifyAccess } from "../services/auth.service.js";
import { prisma } from "../prisma/client.js";
import { respondToViridoMessage } from "../services/virido/respond.js";

export const viridoRouter: IRouter = Router();

/**
 * Loads the latest delivery profile from the database when a Bearer token is present.
 * JWT payloads can lag behind PATCH/profile updates applied mid-session.
 */
async function sessionFromReq(req: { headers: { authorization?: string } }): Promise<AuthUser | null> {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return null;
  try {
    const tokenUser = verifyAccess(header.slice(7));
    if (!tokenUser.id.trim()) return null;
    const row = await prisma.user.findUnique({ where: { id: tokenUser.id } });
    return row ? authUserFromRow(row) : null;
  } catch {
    return null;
  }
}

viridoRouter.post("/message", async (req, res, next) => {
  try {
    const body = ViridoRequestSchema.parse(req.body);
    const sessionUser = await sessionFromReq(req);
    const result = await respondToViridoMessage(body, sessionUser);
    res.json(result);
  } catch (e) {
    next(e);
  }
});
