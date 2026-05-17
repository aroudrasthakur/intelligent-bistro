# Virido



Virido is a demo restaurant ordering experience: a SQLite-backed Express API with Prisma, shared Zod types, and an Expo Router mobile client (NativeWind UI, TanStack Query, Zustand cart, animated touches). The Virido assistant answers menu questions, builds the cart, estimates ETAs, and prompts for delivery details — calling the unified `/api/virido/message` pipeline.



## Structure



| Package | Path | Role |

|--------|------|------|

| `@ib/api` | `apps/api` | Express REST, Prisma, AI parse pipeline (OpenAI JSON + fallback parser) |

| `@ib/mobile` | `apps/mobile` | Expo Router app, NativeWind styling |

| `@virido/shared` | `packages/shared` | Types + Zod schemas shared by API and mobile |



## Prerequisites



- Node 20+

- `pnpm` 10 (`corepack enable` or run via `npx pnpm`)



## First-time setup



From the repo root:



```bash

npx pnpm install

```



pnpm 10 may block dependency postinstall scripts unless they are allowlisted. This repo sets `pnpm.onlyBuiltDependencies` in the root `package.json` for **Prisma** and **esbuild** so `npx pnpm install` can run `prisma generate`/`prisma`'s engine steps without an interactive `pnpm approve-builds`. If you still see blocked scripts after a pnpm upgrade, run `pnpm approve-builds` once and select the same packages, or extend `onlyBuiltDependencies`.



### Environment files



| Goal | Action |

|------|--------|

| API + database + optional OpenAI | Copy `apps/api/.env.example` → `apps/api/.env`, then edit `DATABASE_URL` if needed. |

| Mobile → API URL (physical device / emulator) | Copy `apps/mobile/.env.example` → `apps/mobile/.env` and set `EXPO_PUBLIC_API_BASE_URL` (see below). |



The repository root `.env.example` is only a pointer; runtime config lives next to each app.



**`apps/api/.env` (required)**



- `DATABASE_URL` — SQLite file, e.g. `file:./dev.db` (relative to `apps/api`).

- `PORT` — optional, default `4000`.

- `LISTEN_HOST` — optional, default **`0.0.0.0`** (LAN-visible); use `127.0.0.1` for loopback-only.

- `OPENAI_API_KEY` — optional. If unset or empty, **`/api/ai/parse-order` uses the deterministic fallback parser only** (still fully usable for the demo).

- `OPENAI_MODEL` — optional, default in code uses a small model when the key is present.



**`apps/mobile/.env` (optional)**



- `EXPO_PUBLIC_API_BASE_URL` — where the app sends HTTP requests (menu, parse-order, validate, orders).

  - iOS simulator / Android emulator on the same machine as the API: `http://127.0.0.1:4000` or `http://10.0.2.2:4000` for some Android emulator setups.

  - Physical device: use your computer’s **LAN IP** in `EXPO_PUBLIC_API_BASE_URL`. The API listens on **`0.0.0.0`** by default so LAN clients can connect; override with `LISTEN_HOST` if needed.



`apps/mobile/app.config.ts` reads `EXPO_PUBLIC_API_BASE_URL` into `extra.apiBaseUrl`, which `src/lib/api.ts` uses as the fetch base (with a localhost fallback when unset).



### Database (API)



From `apps/api`:



```bash

npx pnpm prisma migrate dev

npx pnpm prisma db seed

```



If `@prisma/client` is missing after install, run `npx pnpm prisma generate` from `apps/api`.



## Scripts



From root:



```bash

npx pnpm dev          # runs API + Expo together

npx pnpm test         # Vitest in @ib/api and @ib/mobile

```



Per app:



```bash

npx pnpm --filter @ib/api dev

npx pnpm --filter @ib/mobile dev

```



## Highlights



- **Menu & cart REST**: `/api/menu`, `/api/cart/validate`, `/api/orders` (demo acknowledgment response).

- **AI parse**: `POST /api/ai/parse-order` accepts `{ message, cart }`; returns prose + validated `AiCartAction[]`; mobile merges into Zustand.

- **Mobile flow**: Browse menu → item detail modifiers → sticky cart bar → cart checkout (validate → place order → success).



## Notes



This project is intentionally demo-safe: orders are synthesized in `fakerOrder`; always review security and persistence before shipping to production.


