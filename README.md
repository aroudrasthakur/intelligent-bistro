# Virido

Virido is an AI-first food ordering MVP. It uses a SQLite-backed Express API with Prisma, shared Zod types, and an Expo Router mobile client with NativeWind, TanStack Query, and Zustand.

The current MVP discovers real nearby restaurants through the backend, then uses those restaurants as context for AI recommendations. Menus, carts, checkout, delivery fees, and delivery times are still mocked/demo data.

## Structure

| Package | Path | Role |
| --- | --- | --- |
| `@ib/api` | `apps/api` | Express REST API, Prisma, auth, restaurant discovery, assistant endpoints |
| `@ib/mobile` | `apps/mobile` | Expo Router app, location permission flow, restaurant list UI |
| `@virido/shared` | `packages/shared` | Shared Zod schemas and TypeScript types |

## Prerequisites

- Node 20+
- pnpm 10 (`corepack enable`, or use `corepack pnpm ...`)

## First-Time Setup

From the repo root:

```bash
corepack pnpm install
```

If native location support is not linked after install, run:

```bash
corepack pnpm --filter @ib/mobile add expo-location
```

On Windows, Prisma or Expo installs can fail if dev servers or editor Node processes are holding files open. Stop running dev servers first, then retry the install/generate command.

## Environment

Copy these files before running locally:

```bash
cp apps/api/.env.example apps/api/.env
cp apps/mobile/.env.example apps/mobile/.env
```

On PowerShell:

```powershell
Copy-Item apps/api/.env.example apps/api/.env
Copy-Item apps/mobile/.env.example apps/mobile/.env
```

### API

Set these in `apps/api/.env`:

- `DATABASE_URL`: SQLite file, for example `file:./dev.db`.
- `PORT`: optional, defaults to `4000`.
- `LISTEN_HOST`: optional. Use `0.0.0.0` for physical devices on LAN.
- `GOOGLE_PLACES_API_KEY`: optional but recommended for live restaurant discovery. Keep this server-side only.
- `OPENAI_API_KEY`: optional. If unset, AI parsing uses deterministic fallback logic.

When `GOOGLE_PLACES_API_KEY` is missing or Google Places fails, `/api/restaurants/nearby` returns curated mock restaurants so the app remains usable.

### Mobile

Set this in `apps/mobile/.env`:

- `EXPO_PUBLIC_API_BASE_URL`: Express API origin, usually `http://127.0.0.1:4000` for simulator or `http://YOUR_LAN_IP:4000` for a physical device.

Do not put `GOOGLE_PLACES_API_KEY` in any mobile `.env` file.

## Database

From the repo root:

```bash
corepack pnpm --filter @ib/api prisma:migrate
corepack pnpm --filter @ib/api db:seed
```

If Prisma Client generation is needed:

```bash
corepack pnpm --filter @ib/api prisma:generate
```

## Run

Run both apps:

```bash
corepack pnpm dev
```

Run separately:

```bash
corepack pnpm --filter @ib/api dev
corepack pnpm --filter @ib/mobile dev
```

## Restaurant Discovery

`GET /api/restaurants/nearby?lat=<number>&lng=<number>&radius=<meters>&query=<optional>`

The backend validates coordinates, calls Google Places Nearby Search or Text Search server-side, normalizes provider data into the shared `Restaurant` shape, caches repeated rounded-location requests briefly, and falls back to mock data when needed.

Returned restaurants include fields such as name, categories, rating, review count, address, distance, open state, price level, location, and a proxied photo URL.

## AI Recommendation Endpoint

`POST /api/assistant/recommend`

Input:

```json
{
  "message": "healthy and nearby",
  "location": { "lat": 41.88, "lng": -87.63 },
  "restaurants": [],
  "preferences": {}
}
```

The recommendation endpoint ranks only the restaurants supplied in the request. It does not invent restaurants. It makes best-effort recommendations from available metadata for healthy, spicy, cheap, fast, or nearby requests.

## What Is Real vs Mocked

Real in this MVP:

- Auth/session flow
- Device location permission and coordinates
- Nearby restaurant discovery through Google Places when configured
- Server-side provider key handling and photo proxy
- AI recommendation endpoint constrained to provided restaurants

Mocked/demo in this MVP:

- Restaurant menus
- Cart persistence beyond local demo state
- Checkout and payment
- Delivery fees and delivery ETAs
- Real order placement

## Tests

Run all tests:

```bash
corepack pnpm test
```

Run API tests only:

```bash
corepack pnpm --filter @ib/api test
```
