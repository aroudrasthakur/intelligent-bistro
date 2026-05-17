import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { AuthUser, ViridoProfileUpdate } from "@virido/shared";
import type { User } from "@prisma/client";

import { prisma } from "../prisma/client.js";

const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET ?? "bistro-access-secret-dev";
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET ?? "bistro-refresh-secret-dev";
const ACCESS_TTL = "15m";
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export function authUserFromRow(row: User): AuthUser {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    deliveryAddress: row.deliveryAddress,
    deliveryInstructions: row.deliveryInstructions,
  };
}

function signAccess(user: AuthUser): string {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      deliveryAddress: user.deliveryAddress ?? null,
      deliveryInstructions: user.deliveryInstructions ?? null,
    },
    ACCESS_SECRET,
    { expiresIn: ACCESS_TTL },
  );
}

function signRefresh(userId: string): string {
  return jwt.sign({ sub: userId }, REFRESH_SECRET, { expiresIn: "7d" });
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
  if (!id) {
    throw Object.assign(new Error("Invalid access token"), { status: 401 });
  }

  const email = typeof payload.email === "string" ? payload.email : "";
  const name = typeof payload.name === "string" ? payload.name : "";
  const role = typeof payload.role === "string" ? payload.role : "customer";

  return {
    id,
    email,
    name,
    role,
    deliveryAddress:
      typeof payload.deliveryAddress === "string" ? payload.deliveryAddress : null,
    deliveryInstructions:
      typeof payload.deliveryInstructions === "string"
        ? payload.deliveryInstructions
        : null,
  };
}

export async function register(name: string, email: string, password: string) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw Object.assign(new Error("Email already registered"), { status: 409 });

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({ data: { name, email, passwordHash } });

  return issueTokens(user);
}

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw Object.assign(new Error("Invalid credentials"), { status: 401 });

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) throw Object.assign(new Error("Invalid credentials"), { status: 401 });

  return issueTokens(user);
}

export async function refresh(token: string) {
  const record = await prisma.refreshToken.findUnique({ where: { token }, include: { user: true } });
  if (!record || record.expiresAt < new Date())
    throw Object.assign(new Error("Refresh token invalid or expired"), { status: 401 });

  await prisma.refreshToken.delete({ where: { id: record.id } });
  return issueTokens(record.user);
}

export async function logout(token: string) {
  await prisma.refreshToken.deleteMany({ where: { token } });
}

async function issueTokens(row: User) {
  const user = authUserFromRow(row);
  const accessToken = signAccess(user);
  const refreshToken = signRefresh(row.id);

  await prisma.refreshToken.create({
    data: {
      token: refreshToken,
      userId: row.id,
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    },
  });

  return { accessToken, refreshToken, user };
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
