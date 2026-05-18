import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import {
  createHash,
  createHmac,
  createPublicKey,
  type JsonWebKey,
  randomBytes,
  randomInt,
} from "node:crypto";
import type {
  AuthChannel,
  AuthChallenge,
  AuthOtpPurpose,
  AuthProvider,
  AuthResponse,
  AuthUser,
  LoginBody,
  PasswordResetCompleteBody,
  PasswordResetStartBody,
  ProviderAuthBody,
  RegisterBody,
  StartOtpBody,
  VerifyOtpBody,
  ViridoProfileUpdate,
} from "@virido/shared";
import type { AuthOtpChallenge, User } from "@prisma/client";

import { prisma } from "../prisma/client.js";

const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET ?? "bistro-access-secret-dev";
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET ?? "bistro-refresh-secret-dev";
const CONTACT_HASH_SECRET = process.env.AUTH_CONTACT_HASH_SECRET ?? ACCESS_SECRET;
const OAUTH_STATE_SECRET = process.env.AUTH_OAUTH_STATE_SECRET ?? REFRESH_SECRET;

const ACCESS_TTL = "15m";
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const OTP_TTL_MS = Number(process.env.AUTH_OTP_TTL_SECONDS ?? 600) * 1000;
const OTP_MAX_ATTEMPTS = Number(process.env.AUTH_OTP_MAX_ATTEMPTS ?? 5);
const OTP_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const OTP_RATE_LIMIT_MAX = Number(process.env.AUTH_OTP_MAX_PER_WINDOW ?? 5);
const OAUTH_EXCHANGE_TTL_MS = 2 * 60 * 1000;

type Contact = {
  channel: AuthChannel;
  value: string;
};

type ProviderProfile = {
  provider: AuthProvider;
  sub: string;
  email: string | null;
  emailVerified: boolean;
  name: string | null;
};

type OtpChallengeWithUser = AuthOtpChallenge & { user: User | null };

function httpError(message: string, status: number): Error {
  return Object.assign(new Error(message), { status });
}

function assertPublicUrl(value: string, label: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw httpError(`${label} must be a valid URL`, 400);
  }
  if (!["http:", "https:", "virido:", "exp:"].includes(url.protocol)) {
    throw httpError(`${label} uses an unsupported URL scheme`, 400);
  }
  return url.toString();
}

function csvEnv(...names: string[]): string[] {
  for (const name of names) {
    const raw = process.env[name];
    if (raw?.trim()) {
      return raw
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean);
    }
  }
  return [];
}

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw httpError(`${name} is not configured`, 503);
  return value;
}

export function normalizeEmail(input: string): string {
  const value = input.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    throw httpError("Enter a valid email address", 400);
  }
  return value;
}

export function normalizePhone(input: string): string {
  const raw = input.trim();
  if (!raw) throw httpError("Enter a valid phone number", 400);

  if (raw.startsWith("+")) {
    const digits = raw.slice(1).replace(/\D/g, "");
    if (digits.length >= 8 && digits.length <= 15) return `+${digits}`;
  }

  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;

  throw httpError("Enter a valid phone number", 400);
}

function contactFromBody(body: {
  identifier?: string;
  email?: string;
  phone?: string;
}): Contact {
  if (body.email?.trim()) return { channel: "email", value: normalizeEmail(body.email) };
  if (body.phone?.trim()) return { channel: "phone", value: normalizePhone(body.phone) };

  const identifier = body.identifier?.trim();
  if (!identifier) throw httpError("Provide an email address or phone number", 400);
  if (identifier.includes("@")) return { channel: "email", value: normalizeEmail(identifier) };
  return { channel: "phone", value: normalizePhone(identifier) };
}

function hashToken(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function hashDestination(value: string): string {
  return createHmac("sha256", CONTACT_HASH_SECRET).update(value).digest("hex");
}

function maskDestination(channel: string, value: string): string {
  if (channel === "email") {
    const [local, domain] = value.split("@");
    const safeLocal = local.length <= 2 ? `${local[0] ?? "*"}*` : `${local[0]}***${local.at(-1)}`;
    return `${safeLocal}@${domain}`;
  }

  const digits = value.replace(/\D/g, "");
  return digits.length >= 4 ? `***-***-${digits.slice(-4)}` : "***";
}

function makeOtpCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

function makeOpaqueToken(bytes = 48): string {
  return randomBytes(bytes).toString("base64url");
}

export function authUserFromRow(row: User): AuthUser {
  return {
    id: row.id,
    email: row.email,
    phone: row.phone,
    name: row.name,
    role: row.role,
    emailVerifiedAt: row.emailVerifiedAt?.toISOString() ?? null,
    phoneVerifiedAt: row.phoneVerifiedAt?.toISOString() ?? null,
    deliveryAddress: row.deliveryAddress,
    deliveryInstructions: row.deliveryInstructions,
  };
}

function signAccess(user: AuthUser): string {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      phone: user.phone ?? null,
      name: user.name,
      role: user.role,
      emailVerifiedAt: user.emailVerifiedAt ?? null,
      phoneVerifiedAt: user.phoneVerifiedAt ?? null,
      deliveryAddress: user.deliveryAddress ?? null,
      deliveryInstructions: user.deliveryInstructions ?? null,
    },
    ACCESS_SECRET,
    { expiresIn: ACCESS_TTL },
  );
}

export function verifyAccess(token: string): AuthUser {
  const payload = jwt.verify(token, ACCESS_SECRET) as jwt.JwtPayload;

  const rawSub = payload.sub;
  const id =
    typeof rawSub === "string"
      ? rawSub.trim()
      : rawSub !== undefined && rawSub !== null
        ? String(rawSub).trim()
        : "";
  if (!id) throw httpError("Invalid access token", 401);

  const maybeString = (value: unknown) => (typeof value === "string" ? value : null);

  return {
    id,
    email: maybeString(payload.email),
    phone: maybeString(payload.phone),
    name: maybeString(payload.name) ?? "",
    role: maybeString(payload.role) ?? "customer",
    emailVerifiedAt: maybeString(payload.emailVerifiedAt),
    phoneVerifiedAt: maybeString(payload.phoneVerifiedAt),
    deliveryAddress: maybeString(payload.deliveryAddress),
    deliveryInstructions: maybeString(payload.deliveryInstructions),
  };
}

async function issueTokens(row: User): Promise<AuthResponse> {
  const fresh = await prisma.user.update({
    where: { id: row.id },
    data: { lastLoginAt: new Date() },
  });
  const user = authUserFromRow(fresh);
  const accessToken = signAccess(user);
  const refreshToken = makeOpaqueToken();

  await prisma.refreshToken.create({
    data: {
      tokenHash: hashToken(refreshToken),
      userId: fresh.id,
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    },
  });

  return { accessToken, refreshToken, user };
}

function challengeToResponse(row: AuthOtpChallenge): AuthChallenge {
  if (row.channel !== "email" && row.channel !== "phone") {
    throw httpError("Unsupported OTP channel", 500);
  }
  return {
    challengeId: row.id,
    purpose: row.purpose as AuthOtpPurpose,
    channel: row.channel,
    destinationMasked: row.destinationMasked,
    expiresAt: row.expiresAt.toISOString(),
  };
}

async function postWebhook(
  url: string,
  authHeader: string | undefined,
  payload: Record<string, unknown>,
): Promise<void> {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(authHeader ? { Authorization: authHeader } : {}),
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw httpError("OTP delivery provider rejected the request", 502);
}

async function sendTwilioSms(destination: string, body: string): Promise<boolean> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const authToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const from = process.env.TWILIO_FROM_NUMBER?.trim();
  const messagingServiceSid = process.env.TWILIO_MESSAGING_SERVICE_SID?.trim();

  const providerForced = process.env.AUTH_SMS_PROVIDER?.trim().toLowerCase() === "twilio";
  if (!accountSid || !authToken || (!from && !messagingServiceSid)) {
    if (providerForced) {
      throw httpError("Twilio SMS is not fully configured", 503);
    }
    return false;
  }

  const params = new URLSearchParams({
    To: destination,
    Body: body,
  });
  if (messagingServiceSid) params.set("MessagingServiceSid", messagingServiceSid);
  else if (from) params.set("From", from);

  const res = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(accountSid)}/Messages.json`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    },
  );

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.warn(`[auth] Twilio SMS send failed: ${res.status} ${detail.slice(0, 200)}`);
    throw httpError("SMS delivery provider rejected the verification code", 502);
  }

  return true;
}

async function dispatchOtp(channel: AuthChannel, destination: string, code: string, purpose: string) {
  const smsBody = `Your Virido verification code is ${code}. It expires in ${Math.ceil(OTP_TTL_MS / 60_000)} minutes.`;
  const payload = {
    to: destination,
    code,
    purpose,
    appName: "Virido",
    expiresInMinutes: Math.ceil(OTP_TTL_MS / 60_000),
  };

  if (channel === "email") {
    const url = process.env.AUTH_EMAIL_WEBHOOK_URL?.trim();
    if (url) {
      await postWebhook(url, process.env.AUTH_EMAIL_WEBHOOK_AUTH?.trim(), payload);
      return;
    }
  }

  if (channel === "phone") {
    if (await sendTwilioSms(destination, smsBody)) return;

    const url = process.env.AUTH_SMS_WEBHOOK_URL?.trim();
    if (url) {
      await postWebhook(url, process.env.AUTH_SMS_WEBHOOK_AUTH?.trim(), payload);
      return;
    }
  }

  const allowDevLog =
    process.env.NODE_ENV !== "production" && process.env.AUTH_DEV_OTP_DEBUG !== "false";
  if (allowDevLog) {
    console.info(`[auth] OTP ${purpose} for ${destination}: ${code}`);
    return;
  }

  throw httpError("OTP delivery is not configured", 503);
}

async function enforceOtpRateLimit(destinationHash: string, purpose: string): Promise<void> {
  const since = new Date(Date.now() - OTP_RATE_LIMIT_WINDOW_MS);
  const recent = await prisma.authOtpChallenge.count({
    where: { destinationHash, purpose, createdAt: { gte: since } },
  });
  if (recent >= OTP_RATE_LIMIT_MAX) {
    throw httpError("Too many verification attempts. Try again later.", 429);
  }
}

async function createOtpChallenge(input: {
  userId: string | null;
  purpose: AuthOtpPurpose;
  contact: Contact;
  shouldSend: boolean;
}): Promise<AuthChallenge> {
  const destinationHash = hashDestination(input.contact.value);
  await enforceOtpRateLimit(destinationHash, input.purpose);

  const code = makeOtpCode();
  const row = await prisma.authOtpChallenge.create({
    data: {
      userId: input.userId,
      purpose: input.purpose,
      channel: input.contact.channel,
      destinationHash,
      destinationMasked: maskDestination(input.contact.channel, input.contact.value),
      codeHash: await bcrypt.hash(code, 10),
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
      maxAttempts: OTP_MAX_ATTEMPTS,
    },
  });

  if (input.shouldSend) {
    await dispatchOtp(input.contact.channel, input.contact.value, code, input.purpose);
  }

  return challengeToResponse(row);
}

function userContact(user: User, channel: string): Contact | null {
  if (channel === "email" && user.email) return { channel: "email", value: user.email };
  if (channel === "phone" && user.phone) return { channel: "phone", value: user.phone };
  return null;
}

async function verifyOtpChallenge(
  body: VerifyOtpBody,
  allowedPurposes: string[],
): Promise<OtpChallengeWithUser> {
  const challenge = await prisma.authOtpChallenge.findUnique({
    where: { id: body.challengeId },
    include: { user: true },
  });
  if (!challenge || !allowedPurposes.includes(challenge.purpose)) {
    throw httpError("Invalid or expired verification code", 401);
  }
  if (challenge.consumedAt || challenge.expiresAt < new Date()) {
    throw httpError("Invalid or expired verification code", 401);
  }
  if (challenge.attemptCount >= challenge.maxAttempts) {
    throw httpError("Too many incorrect verification attempts", 429);
  }

  const ok = await bcrypt.compare(body.code, challenge.codeHash);
  if (!ok) {
    await prisma.authOtpChallenge.update({
      where: { id: challenge.id },
      data: { attemptCount: { increment: 1 } },
    });
    throw httpError("Invalid or expired verification code", 401);
  }

  await prisma.authOtpChallenge.update({
    where: { id: challenge.id },
    data: { consumedAt: new Date() },
  });

  return challenge;
}

async function markChallengeContactVerified(challenge: OtpChallengeWithUser): Promise<User> {
  if (!challenge.user) throw httpError("Invalid or expired verification code", 401);
  const now = new Date();
  if (challenge.channel === "email") {
    return prisma.user.update({
      where: { id: challenge.user.id },
      data: { emailVerifiedAt: challenge.user.emailVerifiedAt ?? now },
    });
  }
  if (challenge.channel === "phone") {
    return prisma.user.update({
      where: { id: challenge.user.id },
      data: { phoneVerifiedAt: challenge.user.phoneVerifiedAt ?? now },
    });
  }
  throw httpError("Unsupported verification channel", 500);
}

async function findUserByContact(contact: Contact): Promise<User | null> {
  return contact.channel === "email"
    ? prisma.user.findUnique({ where: { email: contact.value } })
    : prisma.user.findUnique({ where: { phone: contact.value } });
}

export async function startRegistration(body: RegisterBody) {
  const contact = contactFromBody(body);
  const existing = await findUserByContact(contact);
  if (existing) {
    throw httpError("Account already exists. Sign in instead.", 409);
  }

  const passwordHash = await bcrypt.hash(body.password, 12);
  const user = await prisma.user.create({
    data: {
      name: body.name.trim(),
      passwordHash,
      email: contact.channel === "email" ? contact.value : null,
      phone: contact.channel === "phone" ? contact.value : null,
    },
  });

  const challenge = await createOtpChallenge({
    userId: user.id,
    purpose: "signup",
    contact,
    shouldSend: true,
  });

  return { requiresOtp: true as const, challenge };
}

export async function passwordLogin(body: LoginBody) {
  const contact = contactFromBody(body);
  const user = await findUserByContact(contact);
  if (!user?.passwordHash) throw httpError("Invalid credentials", 401);

  const ok = await bcrypt.compare(body.password, user.passwordHash);
  if (!ok) throw httpError("Invalid credentials", 401);

  const verified =
    contact.channel === "email" ? Boolean(user.emailVerifiedAt) : Boolean(user.phoneVerifiedAt);

  if (!verified) {
    const challenge = await createOtpChallenge({
      userId: user.id,
      purpose: "login",
      contact,
      shouldSend: true,
    });
    return { requiresOtp: true as const, challenge };
  }

  return issueTokens(user);
}

export async function startOtpLogin(body: StartOtpBody) {
  const contact = contactFromBody({ identifier: body.identifier });
  const user = await findUserByContact(contact);
  const linked =
    user &&
    ((contact.channel === "email" && user.email === contact.value) ||
      (contact.channel === "phone" && user.phone === contact.value));

  const challenge = await createOtpChallenge({
    userId: linked ? user.id : null,
    purpose: body.purpose,
    contact,
    shouldSend: Boolean(linked),
  });

  return { requiresOtp: true as const, challenge };
}

export async function resendOtp(challengeId: string) {
  const challenge = await prisma.authOtpChallenge.findUnique({
    where: { id: challengeId },
    include: { user: true },
  });
  if (!challenge || challenge.consumedAt) {
    throw httpError("Invalid or expired verification challenge", 401);
  }
  if (challenge.expiresAt < new Date(Date.now() - OTP_TTL_MS)) {
    throw httpError("Invalid or expired verification challenge", 401);
  }

  const code = makeOtpCode();
  const updated = await prisma.authOtpChallenge.update({
    where: { id: challenge.id },
    data: {
      codeHash: await bcrypt.hash(code, 10),
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
      attemptCount: 0,
    },
  });

  const contact = challenge.user ? userContact(challenge.user, challenge.channel) : null;
  if (contact) await dispatchOtp(contact.channel, contact.value, code, challenge.purpose);

  return { requiresOtp: true as const, challenge: challengeToResponse(updated) };
}

export async function verifyOtpAndIssueTokens(body: VerifyOtpBody): Promise<AuthResponse> {
  const challenge = await verifyOtpChallenge(body, ["signup", "login", "contact_verification"]);
  const row = await markChallengeContactVerified(challenge);
  return issueTokens(row);
}

export async function startPasswordReset(body: PasswordResetStartBody) {
  const contact = contactFromBody({ identifier: body.identifier });
  const user = await findUserByContact(contact);
  const linked =
    user &&
    ((contact.channel === "email" && user.email === contact.value) ||
      (contact.channel === "phone" && user.phone === contact.value));

  const challenge = await createOtpChallenge({
    userId: linked ? user.id : null,
    purpose: "password_reset",
    contact,
    shouldSend: Boolean(linked),
  });

  return { requiresOtp: true as const, challenge };
}

export async function completePasswordReset(body: PasswordResetCompleteBody): Promise<AuthResponse> {
  const challenge = await verifyOtpChallenge(body, ["password_reset"]);
  const verifiedUser = await markChallengeContactVerified(challenge);
  const passwordHash = await bcrypt.hash(body.newPassword, 12);
  const row = await prisma.user.update({
    where: { id: verifiedUser.id },
    data: { passwordHash },
  });
  return issueTokens(row);
}

export async function refresh(token: string) {
  const tokenHash = hashToken(token);
  const record = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });
  if (!record || record.revokedAt || record.expiresAt < new Date()) {
    throw httpError("Refresh token invalid or expired", 401);
  }

  await prisma.refreshToken.update({
    where: { id: record.id },
    data: { revokedAt: new Date() },
  });
  return issueTokens(record.user);
}

export async function logout(token: string) {
  await prisma.refreshToken.updateMany({
    where: { tokenHash: hashToken(token), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

function providerClientIds(provider: AuthProvider): string[] {
  return provider === "google"
    ? csvEnv("GOOGLE_OAUTH_CLIENT_IDS", "GOOGLE_OAUTH_CLIENT_ID")
    : csvEnv("APPLE_OAUTH_CLIENT_IDS", "APPLE_OAUTH_CLIENT_ID", "APPLE_SERVICE_ID");
}

function primaryProviderClientId(provider: AuthProvider): string {
  const [clientId] = providerClientIds(provider);
  if (!clientId) {
    const env = provider === "google" ? "GOOGLE_OAUTH_CLIENT_ID" : "APPLE_OAUTH_CLIENT_ID";
    throw httpError(`${env} is not configured`, 503);
  }
  return clientId;
}

type ProviderJwk = JsonWebKey & { kid?: string };

const jwksCache = new Map<string, { expiresAt: number; keys: ProviderJwk[] }>();

async function getJwks(jwksUri: string): Promise<ProviderJwk[]> {
  const cached = jwksCache.get(jwksUri);
  if (cached && cached.expiresAt > Date.now()) return cached.keys;

  const res = await fetch(jwksUri);
  if (!res.ok) throw httpError("Could not load identity provider signing keys", 502);
  const body = (await res.json()) as { keys?: ProviderJwk[] };
  const keys = Array.isArray(body.keys) ? body.keys : [];
  jwksCache.set(jwksUri, { keys, expiresAt: Date.now() + 60 * 60 * 1000 });
  return keys;
}

async function verifyProviderToken(
  provider: AuthProvider,
  idToken: string,
): Promise<jwt.JwtPayload> {
  const decoded = jwt.decode(idToken, { complete: true });
  if (!decoded || typeof decoded === "string") {
    throw httpError("Invalid identity token", 401);
  }

  const kid = typeof decoded.header.kid === "string" ? decoded.header.kid : null;
  if (!kid) throw httpError("Invalid identity token", 401);

  const config =
    provider === "google"
      ? {
          jwksUri: "https://www.googleapis.com/oauth2/v3/certs",
          issuer: ["https://accounts.google.com", "accounts.google.com"],
          audiences: providerClientIds("google"),
        }
      : {
          jwksUri: "https://appleid.apple.com/auth/keys",
          issuer: "https://appleid.apple.com",
          audiences: providerClientIds("apple"),
        };

  if (config.audiences.length === 0) {
    throw httpError(`${provider} client id is not configured`, 503);
  }

  const jwk = (await getJwks(config.jwksUri)).find((key) => key.kid === kid);
  if (!jwk) throw httpError("Identity provider signing key not found", 401);

  const pem = createPublicKey({ key: jwk, format: "jwk" }).export({
    type: "spki",
    format: "pem",
  });
  const audience = config.audiences as [string, ...string[]];
  const issuer = Array.isArray(config.issuer)
    ? (config.issuer as [string, ...string[]])
    : config.issuer;

  return jwt.verify(idToken, pem, {
    algorithms: ["RS256"],
    audience,
    issuer,
  }) as jwt.JwtPayload;
}

function boolClaim(value: unknown): boolean {
  return value === true || value === "true" || value === 1 || value === "1";
}

async function providerProfileFromToken(body: ProviderAuthBody): Promise<ProviderProfile> {
  const payload = await verifyProviderToken(body.provider, body.idToken);
  const sub = typeof payload.sub === "string" ? payload.sub : "";
  if (!sub) throw httpError("Invalid identity token", 401);

  if (body.nonce && typeof payload.nonce === "string" && payload.nonce !== body.nonce) {
    throw httpError("Invalid identity token nonce", 401);
  }

  const rawEmail = typeof payload.email === "string" ? payload.email : null;
  return {
    provider: body.provider,
    sub,
    email: rawEmail ? normalizeEmail(rawEmail) : null,
    emailVerified: boolClaim(payload.email_verified) || body.provider === "apple",
    name:
      body.name?.trim() ||
      (typeof payload.name === "string" ? payload.name.trim() : null) ||
      null,
  };
}

function displayNameFromProfile(profile: ProviderProfile): string {
  if (profile.name) return profile.name.slice(0, 80);
  if (profile.email) return profile.email.split("@")[0].replace(/[._-]+/g, " ").slice(0, 80);
  return "Virido Guest";
}

export async function providerLogin(body: ProviderAuthBody): Promise<AuthResponse> {
  const profile = await providerProfileFromToken(body);
  const existingIdentity = await prisma.authIdentity.findUnique({
    where: {
      provider_providerUserId: {
        provider: profile.provider,
        providerUserId: profile.sub,
      },
    },
    include: { user: true },
  });

  if (existingIdentity) {
    await prisma.authIdentity.update({
      where: { id: existingIdentity.id },
      data: { lastUsedAt: new Date(), email: profile.email },
    });
    return issueTokens(existingIdentity.user);
  }

  const existingUser =
    profile.email && profile.emailVerified
      ? await prisma.user.findUnique({ where: { email: profile.email } })
      : null;

  const user = existingUser
    ? await prisma.user.update({
        where: { id: existingUser.id },
        data: {
          emailVerifiedAt: existingUser.emailVerifiedAt ?? new Date(),
          name: existingUser.name || displayNameFromProfile(profile),
        },
      })
    : await prisma.user.create({
        data: {
          name: displayNameFromProfile(profile),
          email: profile.email,
          emailVerifiedAt: profile.email && profile.emailVerified ? new Date() : null,
        },
      });

  await prisma.authIdentity.create({
    data: {
      userId: user.id,
      provider: profile.provider,
      providerUserId: profile.sub,
      email: profile.email,
      lastUsedAt: new Date(),
    },
  });

  return issueTokens(user);
}

type OAuthState = {
  provider: AuthProvider;
  appRedirectUri: string;
};

function signOAuthState(state: OAuthState): string {
  return jwt.sign(state, OAUTH_STATE_SECRET, { expiresIn: "10m" });
}

function verifyOAuthState(raw: string, provider: AuthProvider): OAuthState {
  const payload = jwt.verify(raw, OAUTH_STATE_SECRET) as jwt.JwtPayload;
  if (payload.provider !== provider || typeof payload.appRedirectUri !== "string") {
    throw httpError("Invalid OAuth state", 401);
  }
  return {
    provider,
    appRedirectUri: payload.appRedirectUri,
  };
}

export function buildOAuthAuthorizationUrl(input: {
  provider: AuthProvider;
  appRedirectUri: string;
  callbackUri: string;
}): string {
  const appRedirectUri = assertPublicUrl(input.appRedirectUri, "redirectUri");
  const callbackUri = assertPublicUrl(input.callbackUri, "callbackUri");
  const state = signOAuthState({ provider: input.provider, appRedirectUri });
  const clientId = primaryProviderClientId(input.provider);

  if (input.provider === "google") {
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.searchParams.set("client_id", clientId);
    url.searchParams.set("redirect_uri", callbackUri);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("scope", "openid email profile");
    url.searchParams.set("state", state);
    url.searchParams.set("prompt", "select_account");
    return url.toString();
  }

  const url = new URL("https://appleid.apple.com/auth/authorize");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", callbackUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("response_mode", "form_post");
  url.searchParams.set("scope", "name email");
  url.searchParams.set("state", state);
  return url.toString();
}

function appleClientSecret(): string {
  const teamId = requireEnv("APPLE_TEAM_ID");
  const keyId = requireEnv("APPLE_KEY_ID");
  const clientId = primaryProviderClientId("apple");
  const privateKey = requireEnv("APPLE_PRIVATE_KEY").replace(/\\n/g, "\n");
  return jwt.sign({}, privateKey, {
    algorithm: "ES256",
    issuer: teamId,
    audience: "https://appleid.apple.com",
    subject: clientId,
    keyid: keyId,
    expiresIn: "10m",
  });
}

async function exchangeOAuthAuthorizationCode(input: {
  provider: AuthProvider;
  code: string;
  callbackUri: string;
}): Promise<string> {
  const clientId = primaryProviderClientId(input.provider);
  const params = new URLSearchParams({
    client_id: clientId,
    code: input.code,
    grant_type: "authorization_code",
    redirect_uri: input.callbackUri,
  });

  if (input.provider === "google") {
    params.set("client_secret", requireEnv("GOOGLE_OAUTH_CLIENT_SECRET"));
  } else {
    params.set("client_secret", appleClientSecret());
  }

  const tokenUrl =
    input.provider === "google"
      ? "https://oauth2.googleapis.com/token"
      : "https://appleid.apple.com/auth/token";

  const res = await fetch(tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString(),
  });
  const payload = (await res.json()) as { id_token?: string; error?: string };
  if (!res.ok || !payload.id_token) {
    throw httpError(`Could not finish ${input.provider} sign in`, 502);
  }
  return payload.id_token;
}

async function createOAuthExchangeCode(userId: string): Promise<string> {
  const code = makeOpaqueToken(32);
  await prisma.authOtpChallenge.create({
    data: {
      userId,
      purpose: "oauth_exchange",
      channel: "app",
      destinationHash: hashDestination(code),
      destinationMasked: "Virido app",
      codeHash: await bcrypt.hash(code, 10),
      expiresAt: new Date(Date.now() + OAUTH_EXCHANGE_TTL_MS),
      maxAttempts: 1,
    },
  });
  return code;
}

export async function completeBrowserOAuth(input: {
  provider: AuthProvider;
  code: string;
  state: string;
  callbackUri: string;
}): Promise<{ appRedirectUri: string; exchangeCode: string }> {
  const state = verifyOAuthState(input.state, input.provider);
  const idToken = await exchangeOAuthAuthorizationCode({
    provider: input.provider,
    code: input.code,
    callbackUri: input.callbackUri,
  });
  const auth = await providerLogin({ provider: input.provider, idToken });
  const exchangeCode = await createOAuthExchangeCode(auth.user.id);
  return { appRedirectUri: state.appRedirectUri, exchangeCode };
}

export async function exchangeOAuthCode(code: string): Promise<AuthResponse> {
  const row = await prisma.authOtpChallenge.findFirst({
    where: {
      purpose: "oauth_exchange",
      destinationHash: hashDestination(code),
      consumedAt: null,
      expiresAt: { gt: new Date() },
    },
    include: { user: true },
  });
  if (!row?.user || !(await bcrypt.compare(code, row.codeHash))) {
    throw httpError("Invalid or expired OAuth exchange code", 401);
  }
  await prisma.authOtpChallenge.update({
    where: { id: row.id },
    data: { consumedAt: new Date() },
  });
  return issueTokens(row.user);
}

/** Applies structured delivery updates suggested by Virido (authenticated flows only). */
export async function updateUserDeliveryFromVirido(
  userId: string,
  patch: ViridoProfileUpdate,
): Promise<AuthUser> {
  const data: {
    deliveryAddress?: string | null;
    deliveryInstructions?: string | null;
  } = {};

  if (patch.deliveryAddress !== undefined) {
    const t = patch.deliveryAddress?.trim();
    data.deliveryAddress = t?.length ? t.slice(0, 600) : null;
  }
  if (patch.deliveryInstructions !== undefined) {
    const t = patch.deliveryInstructions?.trim();
    data.deliveryInstructions = t?.length ? t.slice(0, 600) : null;
  }

  const row =
    Object.keys(data).length > 0
      ? await prisma.user.update({ where: { id: userId }, data })
      : await prisma.user.findUniqueOrThrow({ where: { id: userId } });

  return authUserFromRow(row);
}

export async function updateProfileDelivery(userId: string, patch: ViridoProfileUpdate) {
  const row = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(patch.deliveryAddress !== undefined
        ? {
            deliveryAddress: patch.deliveryAddress?.trim()
              ? patch.deliveryAddress.trim().slice(0, 600)
              : null,
          }
        : {}),
      ...(patch.deliveryInstructions !== undefined
        ? {
            deliveryInstructions: patch.deliveryInstructions?.trim()
              ? patch.deliveryInstructions.trim().slice(0, 600)
              : null,
          }
        : {}),
    },
  });

  const user = authUserFromRow(row);
  return { accessToken: signAccess(user), user };
}
