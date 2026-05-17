---
name: project-auth
description: JWT auth system added to virido — backend service/routes/middleware + mobile screens and store
metadata:
  type: project
---

JWT-based authentication was added across the full stack (2026-05-15).

**Why:** User requested authentication with sign-in/sign-up screens and a modern theme matching the bistro aesthetic.

**How to apply:** Auth is fully wired. When touching user-sensitive routes, use `requireAuth` middleware. Mobile auto-redirects unauthenticated users to `/(auth)/sign-in`.

## Backend (apps/api)
- `jsonwebtoken` + `bcryptjs` added as dependencies
- `User` and `RefreshToken` models added to Prisma schema (migration: `20260516023959_add_auth`)
- `src/services/auth.service.ts` — register, login, refresh, logout, token issuing
- `src/middleware/auth.middleware.ts` — `requireAuth` middleware (JWT verification)
- `src/routes/auth.routes.ts` — POST /api/auth/{register,login,refresh,logout}, GET /api/auth/me
- `src/app.ts` — auth router mounted at `/api/auth`; error handler reads `.status` from Error objects
- JWT secrets from env: `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` (defaults to insecure dev strings)
- Access token: 15min TTL; Refresh token: 7 days, stored in DB for revocation

## Shared (packages/shared)
- `auth.types.ts` — Zod schemas: RegisterBodySchema, LoginBodySchema, RefreshBodySchema, AuthResponseSchema

## Mobile (apps/mobile)
- `src/features/auth/auth.store.ts` — Zustand + AsyncStorage persist store for accessToken/refreshToken/user
- `src/features/auth/useAuth.ts` — TanStack Query mutations: useLogin, useRegister, useLogout
- `src/lib/api.ts` — now injects `Authorization: Bearer <token>` on all requests; auto-refreshes on 401
- `app/(auth)/_layout.tsx` + `sign-in.tsx` + `sign-up.tsx` — auth screen group (header hidden)
- `app/_layout.tsx` — `AuthGuard` component: shows spinner while hydrating, redirects to sign-in if unauthenticated
- `src/components/AuthInput.tsx` — reusable floating-label input with eye toggle for passwords
- `app/index.tsx` — shows user first name in hero banner + logout button (LogOut icon)

## Design theme
Dark espresso (`#1F1A17`) hero header, cream (`#FBF7F2`) form card with rounded top corners, terracotta accent (`#D9531E`) buttons, floating label inputs with Reanimated animations.
