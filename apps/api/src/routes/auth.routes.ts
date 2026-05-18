import {
  type NextFunction,
  type Request,
  type Response,
  type Router,
  Router as ExpressRouter,
} from "express";
import {
  AuthProviderSchema,
  LoginBodySchema,
  OAuthExchangeBodySchema,
  PasswordResetCompleteBodySchema,
  PasswordResetStartBodySchema,
  ProfileUpdateBodySchema,
  ProviderAuthBodySchema,
  RefreshBodySchema,
  RegisterBodySchema,
  StartOtpBodySchema,
  VerifyOtpBodySchema,
} from "@virido/shared";
import { z } from "zod";
import {
  authUserFromRow,
  buildOAuthAuthorizationUrl,
  completeBrowserOAuth,
  completePasswordReset,
  exchangeOAuthCode,
  logout,
  passwordLogin,
  providerLogin,
  refresh,
  resendOtp,
  startOtpLogin,
  startPasswordReset,
  startRegistration,
  updateProfileDelivery,
  verifyOtpAndIssueTokens,
} from "../services/auth.service.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { prisma } from "../prisma/client.js";

export const authRouter: Router = ExpressRouter();

const ResendOtpBodySchema = z.object({
  challengeId: z.string().min(1),
});

function publicApiBase(req: Request) {
  const configured = process.env.AUTH_PUBLIC_API_BASE_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  return `${req.protocol}://${req.get("host")}`;
}

function providerCallbackUri(req: Request, provider: "google" | "apple") {
  return `${publicApiBase(req)}/api/auth/oauth/${provider}/callback`;
}

function appendOAuthError(redirectUri: string, message: string): string {
  const url = new URL(redirectUri);
  url.searchParams.set("error", message);
  return url.toString();
}

authRouter.post("/register", async (req, res, next) => {
  try {
    const body = RegisterBodySchema.parse(req.body);
    const result = await startRegistration(body);
    res.status(202).json(result);
  } catch (err) {
    next(err);
  }
});

authRouter.post("/login", async (req, res, next) => {
  try {
    const body = LoginBodySchema.parse(req.body);
    const result = await passwordLogin(body);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

authRouter.post("/otp/start", async (req, res, next) => {
  try {
    const body = StartOtpBodySchema.parse(req.body);
    const result = await startOtpLogin(body);
    res.status(202).json(result);
  } catch (err) {
    next(err);
  }
});

authRouter.post("/otp/resend", async (req, res, next) => {
  try {
    const { challengeId } = ResendOtpBodySchema.parse(req.body);
    const result = await resendOtp(challengeId);
    res.status(202).json(result);
  } catch (err) {
    next(err);
  }
});

authRouter.post("/otp/verify", async (req, res, next) => {
  try {
    const body = VerifyOtpBodySchema.parse(req.body);
    const result = await verifyOtpAndIssueTokens(body);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

authRouter.post("/password/reset/start", async (req, res, next) => {
  try {
    const body = PasswordResetStartBodySchema.parse(req.body);
    const result = await startPasswordReset(body);
    res.status(202).json(result);
  } catch (err) {
    next(err);
  }
});

authRouter.post("/password/reset/complete", async (req, res, next) => {
  try {
    const body = PasswordResetCompleteBodySchema.parse(req.body);
    const result = await completePasswordReset(body);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

authRouter.post("/provider", async (req, res, next) => {
  try {
    const body = ProviderAuthBodySchema.parse(req.body);
    const result = await providerLogin(body);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

authRouter.get("/oauth/:provider/start", async (req, res, next) => {
  try {
    const provider = AuthProviderSchema.parse(req.params.provider);
    const redirectUri =
      typeof req.query.redirectUri === "string" ? req.query.redirectUri : "";
    const url = buildOAuthAuthorizationUrl({
      provider,
      appRedirectUri: redirectUri,
      callbackUri: providerCallbackUri(req, provider),
    });
    res.redirect(url);
  } catch (err) {
    next(err);
  }
});

async function oauthCallback(req: Request, res: Response, next: NextFunction) {
  const provider = AuthProviderSchema.safeParse(req.params.provider);
  const code = typeof req.body?.code === "string" ? req.body.code : req.query.code;
  const state = typeof req.body?.state === "string" ? req.body.state : req.query.state;

  try {
    if (!provider.success || typeof code !== "string" || typeof state !== "string") {
      throw Object.assign(new Error("Invalid OAuth callback"), { status: 400 });
    }

    const result = await completeBrowserOAuth({
      provider: provider.data,
      code,
      state,
      callbackUri: providerCallbackUri(req, provider.data),
    });
    const redirect = new URL(result.appRedirectUri);
    redirect.searchParams.set("code", result.exchangeCode);
    res.redirect(redirect.toString());
  } catch (err) {
    const fallback =
      typeof req.query.redirectUri === "string" ? req.query.redirectUri : "virido://oauth-callback";
    try {
      res.redirect(appendOAuthError(fallback, "oauth_failed"));
    } catch {
      next(err);
    }
  }
}

authRouter.get("/oauth/:provider/callback", oauthCallback);
authRouter.post("/oauth/:provider/callback", oauthCallback);

authRouter.post("/oauth/exchange", async (req, res, next) => {
  try {
    const { code } = OAuthExchangeBodySchema.parse(req.body);
    const result = await exchangeOAuthCode(code);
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
