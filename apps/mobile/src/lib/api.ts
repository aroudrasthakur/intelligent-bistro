import Constants from "expo-constants";

function readExtra(): Record<string, unknown> {
  const raw =
    Constants.expoConfig?.extra ??
    (Constants.manifest as Record<string, unknown> | undefined)?.extra ??
    {};
  if (typeof raw === "object" && raw !== null && !Array.isArray(raw)) return raw as Record<string, unknown>;
  return {};
}

function getApiBaseUrl(): string {
  const apiBaseUrl = readExtra().apiBaseUrl;
  return typeof apiBaseUrl === "string" && apiBaseUrl.length ? apiBaseUrl : "http://localhost:4000";
}

export async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const base = getApiBaseUrl();
  const res = await fetch(`${base}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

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

  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(`Invalid JSON (${res.status}): ${text.slice(0, 200)}`);
  }
}
