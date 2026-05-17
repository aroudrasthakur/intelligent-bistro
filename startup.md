# Virido — startup guide

Use this checklist the first time you open the repo and whenever you clone it on a new machine.

## What you need installed

| Requirement | Notes |
|-------------|--------|
| **Node.js 20+** | [nodejs.org](https://nodejs.org) or `nvm`/Volta/FNM |
| **pnpm 10** | `corepack enable` then `corepack prepare pnpm@10.18.3 --activate`, or rely on **`npx pnpm`** (no global install needed) |
| **Git** | To clone the repository |
| **Expo toolchain** | For simulators/emulators or a physical device with **Expo Go** (details follow the Expo CLI prompts) |

Optional: Xcode (iOS Simulator), Android Studio + emulator — only if you are not testing on a physical phone with Expo Go.

---

## 1. Get the code and dependencies

From a terminal, in the folder where you keep projects:

```bash
git clone <your-repo-url> virido
cd virido
```

Install all workspace packages (API, mobile, shared) from the **repository root**:

```bash
npx pnpm install
```

If prompted about blocked install scripts after a future pnpm upgrade, run `pnpm approve-builds` once, or rely on root `pnpm.onlyBuiltDependencies` in `package.json` (Prisma + esbuild).

If the API crashes with **`Cannot find package '@virido/shared'`**, dependencies were not installed with pnpm from the repo root (or `npm install` was run inside `apps/api`, which does not link `workspace:*` packages). Fix: from the repo root, remove `node_modules` and **`npx pnpm install`** again, then start with **`npx pnpm dev`**. After a fresh install you may need **`cd apps/api && npx pnpm prisma generate`** once if Prisma Client is missing.

---

## 2. Environment files

| App | Template | Destination |
|-----|----------|-------------|
| API | `apps/api/.env.example` | **`apps/api/.env`** |
| Mobile (recommended for device/LAN testing) | `apps/mobile/.env.example` | **`apps/mobile/.env`** |

Examples (Unix-style paths; on Windows Git Bash/WSL behave the same; in PowerShell use `Copy-Item`):

```bash
cp apps/api/.env.example apps/api/.env
cp apps/mobile/.env.example apps/mobile/.env
```

**API (`apps/api/.env`):** At minimum set `DATABASE_URL` (SQLite), e.g. `file:./dev.db`. `OPENAI_API_KEY` is optional (empty ⇒ fallback parser only). Optional: `PORT`, `LISTEN_HOST`, `OPENAI_MODEL`.

**Mobile (`apps/mobile/.env`):** Set `EXPO_PUBLIC_API_BASE_URL` to wherever the API is reachable:

- Same machine + iOS Simulator: often `http://127.0.0.1:4000`
- Android emulator pointing at host: often **`http://10.0.2.2:4000`**
- Physical phone on Wi‑Fi: `http://<your-computer-LAN-ip>:4000`

The API defaults to listening on **`0.0.0.0`** so LAN devices can connect; tighten with `LISTEN_HOST=127.0.0.1` if you want loopback-only.

---

## 3. Database (migrate + seed)

Run these from **`apps/api`** (still using pnpm):

```bash
cd apps/api
npx pnpm prisma migrate dev
npx pnpm prisma db seed
```

If Prisma Client is missing or out of date after install:

```bash
cd apps/api
npx pnpm prisma generate
```

That also fixes **`does not provide an export named 'PrismaClient'`** — the schema client must exist before imports resolve. **`@ib/api` runs `prisma generate` on `postinstall`** after a normal root `pnpm install`.

---

## 4. Run the apps

Return to **repo root** if you changed directories.

**Both API + Expo together:**

```bash
npx pnpm dev
```

**Separate terminals (easier debugging):**

```bash
npx pnpm --filter @ib/api dev
```

```bash
npx pnpm --filter @ib/mobile dev
```

Expect the API log to show it is listening on port **4000** (unless you changed `PORT`). In the Expo CLI, press **`i`** (iOS), **`a`** (Android), scan the QR code for Expo Go on a physical device.

---

## 5. Quick sanity checks

- **Health:** Open `http://localhost:4000/api/health` in a browser (or `curl` it). You should see JSON including `parser: "openai"` or **`"fallback"`** depending on whether `OPENAI_API_KEY` is set.
- **Menu:** `GET http://localhost:4000/api/menu` should return categories and items.
- **Mobile:** Pull to refresh on the home screen — if menu fails to load, re-check **`EXPO_PUBLIC_API_BASE_URL`** and that the API is reachable from that network context.

---

## 6. Common issues

| Symptom | What to try |
|---------|--------------|
| `pnpm` not found | Use `npx pnpm …` from the repo root |
| `@prisma/client` errors | `cd apps/api && npx pnpm prisma generate` |
| Physical device cannot reach API | Firewall; correct LAN IP in `EXPO_PUBLIC_API_BASE_URL`; API `LISTEN_HOST` not forcing `127.0.0.1` unless intended |
| Android emulator cannot reach `localhost` | Use `http://10.0.2.2:4000` in mobile `.env` |
| Wrong Node version | Upgrade to Node 20+ |

---

## 7. Optional: verify tests

From repo root:

```bash
npx pnpm test
```

---

More architecture and REST details live in **`README.md`**.
