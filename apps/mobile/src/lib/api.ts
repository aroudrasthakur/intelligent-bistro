import type { AuthResponse } from "@virido/shared";
import Constants from "expo-constants";
import { useAuthStore } from "../features/auth/auth.store";

const REQUEST_TIMEOUT_MS = 35_000;

function readExtra(): Record<string, unknown> {
  const raw =
    Constants.expoConfig?.extra ??
    (Constants.manifest as Record<string, unknown> | undefined)?.extra ??
    {};
  if (typeof raw === "object" && raw !== null && !Array.isArray(raw)) return raw as Record<string, unknown>;
  return {};
}

/** Host from Metro `hostUri` (may be LAN IP or a tunnel hostname). */
function getHostUriHost(): string | null {
  const expo = Constants.expoConfig as { hostUri?: string } | undefined;
  const legacy = Constants.manifest as { hostUri?: string } | undefined;
  const uri = expo?.hostUri ?? legacy?.hostUri;
  if (!uri || typeof uri !== "string") return null;
  const host = uri.split(":")[0]?.trim();
  return host || null;
}

function isTunnelHostname(host: string): boolean {
  const h = host.toLowerCase();
  return (
    h.includes("exp.direct") ||
    h.includes("exp.host") ||
    h.includes("ngrok") ||
    h.includes("tunnel")
  );
}

/** Metro often publishes the dev machine LAN IP here even when the JS bundle loads over Expo tunnel — use it for localhost→machine substitution. */
function collectMetroDebuggerHosts(): string[] {
  const out: string[] = [];
  const m = Constants.manifest as Record<string, unknown> | undefined;
  if (typeof m?.debuggerHost === "string") out.push(m.debuggerHost);

  const m2 = Constants.manifest2 as Record<string, unknown> | undefined;
  if (!m2) return out;

  if (typeof m2.debuggerHost === "string") out.push(m2.debuggerHost);

  const root = (
    (m2 as { extra?: { expoClient?: { debuggerHost?: string } } }).extra?.expoClient?.debuggerHost
  );
  if (typeof root === "string") out.push(root);

  const expoGo = (m2 as { extra?: { expoGo?: { debuggerHost?: string } } }).extra?.expoGo?.debuggerHost;
  if (typeof expoGo === "string") out.push(expoGo);

  return out;
}

function usableSubstitutionHost(hostname: string | undefined | null): string | null {
  if (!hostname) return null;
  const h = hostname.trim().toLowerCase();
  if (!h || h === "localhost" || h === "127.0.0.1") return null;
  if (isTunnelHostname(h)) return null;
  return hostname.trim();
}

function hostSegmentFromDebuggerString(v: string): string | null {
  return usableSubstitutionHost(v.split(":")[0]);
}

/** First usable hostname from debuggerHost fields (`192.168.x.x`, `10.x.x.x`, etc.). */
function getLanHostFromMetroDebuggerFields(): string | null {
  for (const dbg of collectMetroDebuggerHosts()) {
    const host = hostSegmentFromDebuggerString(dbg);
    if (host) return host;
  }
  return null;
}

function hostnameFromExtraOverride(raw: string): string | null {
  try {
    const trimmed = raw.trim();
    const withScheme = trimmed.includes("://") ? trimmed : `http://${trimmed}`;
    return usableSubstitutionHost(new URL(withScheme).hostname);
  } catch {
    return null;
  }
}

/** When the API URL is localhost/127.0.0.1, replace hostname with something the device can route to your dev PC. */
function getLoopbackSubstitutionHost(): string | null {
  const fromDebugger = getLanHostFromMetroDebuggerFields();
  if (fromDebugger) return fromDebugger;

  const override = readExtra().apiDevSubstitutionHost;
  if (typeof override === "string" && override.length > 0) {
    const h = hostnameFromExtraOverride(override);
    if (h) return h;
  }

  const packagerHost = getHostUriHost();
  const usable = usableSubstitutionHost(packagerHost);
  if (usable) return usable;

  return null;
}

/**
 * Resolves the REST API origin. When `extra.apiBaseUrl` uses localhost but the app runs
 * on a physical device, `localhost` refers to the phone — substitute the dev-machine host
 * (Metro debugger LAN IP preferred; otherwise `hostUri` when not a tunnel hostname).
 *
 * Tunnel mode: `hostUri` is often a tunnel hostname, so localhost would never be substituted.
 * Prefer `debuggerHost` (LAN IP) or set EXPO_PUBLIC_API_DEV_HOST / EXPO_PUBLIC_API_BASE_URL.
 */
export function getApiBaseUrl(): string {
  const extraUrl = readExtra().apiBaseUrl;
  const configured =
    typeof extraUrl === "string" && extraUrl.length ? extraUrl : "http://localhost:4000";

  let url: URL;
  try {
    url = new URL(configured);
  } catch {
    return configured.replace(/\/$/, "");
  }

  const hostname = url.hostname;
  const isLoopback = hostname === "localhost" || hostname === "127.0.0.1";
  if (!isLoopback) return url.toString().replace(/\/$/, "");

  const devHost = getLoopbackSubstitutionHost();
  if (devHost) {
    url.hostname = devHost;
    return url.toString().replace(/\/$/, "");
  }

  return url.toString().replace(/\/$/, "");
}

/** Expo Metro / random servers often return HTML shell with 200 — JSON APIs must not look like this. */
function responseLooksLikeHtml(body: string): boolean {
  const s = body.trimStart().toLowerCase();
  return s.startsWith("<!doctype") || s.startsWith("<html") || s.startsWith("<head>");
}

function htmlInsteadOfJsonError(status: number, base: string): Error {
  const metroLikely =
    base.includes(":8081") || base.includes(":19006")
      ? " The URL looks like Expo Metro/Web, not the REST API."
      : "";
  return new Error(
    `Expected JSON from the API but got HTML (${status}).${metroLikely} Set EXPO_PUBLIC_API_BASE_URL to your Express origin (typically port **4000**). Resolved base: ${base}`,
  );
}

function parseJsonBody<T>(text: string, status: number, base: string): T {
  const trimmed = text.trim();
  if (responseLooksLikeHtml(trimmed)) {
    throw htmlInsteadOfJsonError(status, base);
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(`Invalid JSON (${status}): ${trimmed.slice(0, 200)}`);
  }
}

async function fetchWithTimeout(input: string, init?: RequestInit): Promise<Response> {
  const unreachableHint = (origin: string) =>
    [
      "",
      "(Could not reach the API)",
      `- Target: ${origin}`,
      `- With Expo tunnel, set apps/mobile/.env to your machine's LAN URL, e.g. EXPO_PUBLIC_API_BASE_URL=http://192.168.1.X:4000`,
      `- Or EXPO_PUBLIC_API_DEV_HOST=192.168.1.X if you keep the base URL on localhost.`,
      `- Ensure apps/api runs (pnpm --filter @ib/api dev), port 4000, and firewall allows LAN.`,
    ].join("\n");

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(input, {
      ...init,
      signal: ctrl.signal,
    });
  } catch (err) {
    const base = getApiBaseUrl();
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error(`Request timed out after ${REQUEST_TIMEOUT_MS / 1000}s.${unreachableHint(base)}`);
    }
    const msg = err instanceof Error ? err.message : String(err);
    if (/network request failed|failed to fetch|timed out/i.test(msg)) {
      throw new Error(`${msg}${unreachableHint(base)}`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function tryRefresh(): Promise<string | null> {
  const { refreshToken, setTokens, clearAuth } = useAuthStore.getState();
  if (!refreshToken) return null;

  try {
    const base = getApiBaseUrl();
    const res = await fetchWithTimeout(`${base}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) {
      clearAuth();
      return null;
    }
    const data = (await res.json()) as AuthResponse;
    setTokens(data.accessToken, data.refreshToken, data.user);
    return data.accessToken;
  } catch {
    return null;
  }
}

export async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const base = getApiBaseUrl();
  const token = useAuthStore.getState().accessToken;
  const authHeaders: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

  const res = await fetchWithTimeout(`${base}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...authHeaders,
      ...(init?.headers ?? {}),
    },
  });

  if (res.status === 401 && token) {
    const newToken = await tryRefresh();
    if (newToken) {
      const retryRes = await fetchWithTimeout(`${base}${path}`, {
        ...init,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${newToken}`,
          ...(init?.headers ?? {}),
        },
      });
      const retryText = await retryRes.text();
      if (!retryRes.ok) {
        let detail = retryText.trim().slice(0, 280);
        try {
          const b = JSON.parse(retryText) as { error?: string };
          if (b.error) detail = b.error;
        } catch {
          /* */
        }
        throw new Error(`Request failed (${retryRes.status} ${retryRes.statusText}): ${detail || "(empty body)"}`);
      }
      return parseJsonBody<T>(retryText, retryRes.status, base);
    }
  }

  const text = await res.text();

  if (!res.ok) {
    let detail = text.trim().slice(0, 280);
    try {
      const body = JSON.parse(text) as { error?: string };
      if (typeof body.error === "string" && body.error.length) detail = body.error;
    } catch {
      /* retain raw truncated body fragment */
    }
    throw new Error(`Request failed (${res.status} ${res.statusText}): ${detail || "(empty body)"}`);
  }

  return parseJsonBody<T>(text, res.status, base);
}
