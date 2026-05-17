import { useMutation } from "@tanstack/react-query";
import type { AuthResponse, LoginBody, RegisterBody } from "@virido/shared";
import { fetchJson } from "../../lib/api";
import { useAuthStore } from "./auth.store";

export function useLogin() {
  const setTokens = useAuthStore((s) => s.setTokens);
  return useMutation({
    mutationFn: (body: LoginBody) => fetchJson<AuthResponse>("/api/auth/login", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: (data) => setTokens(data.accessToken, data.refreshToken, data.user),
  });
}

export function useRegister() {
  const setTokens = useAuthStore((s) => s.setTokens);
  return useMutation({
    mutationFn: (body: RegisterBody) => fetchJson<AuthResponse>("/api/auth/register", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: (data) => setTokens(data.accessToken, data.refreshToken, data.user),
  });
}

export function useLogout() {
  const { refreshToken, clearAuth } = useAuthStore();
  return useMutation({
    mutationFn: async () => {
      if (refreshToken) {
        await fetchJson("/api/auth/logout", { method: "POST", body: JSON.stringify({ refreshToken }) }).catch(() => {});
      }
    },
    onSettled: () => clearAuth(),
  });
}
