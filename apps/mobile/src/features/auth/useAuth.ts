import { useMutation } from "@tanstack/react-query";
import type {
  AuthFlowResponse,
  AuthResponse,
  LoginBody,
  OAuthExchangeBody,
  PasswordResetCompleteBody,
  PasswordResetStartBody,
  ProviderAuthBody,
  RegisterBody,
  StartOtpBody,
  VerifyOtpBody,
} from "@virido/shared";
import { fetchJson } from "../../lib/api";
import { useAuthStore } from "./auth.store";

export function isAuthResponse(data: AuthFlowResponse | AuthResponse): data is AuthResponse {
  return "accessToken" in data && "refreshToken" in data;
}

export function useLogin() {
  const setTokens = useAuthStore((s) => s.setTokens);
  return useMutation({
    mutationFn: (body: LoginBody) => fetchJson<AuthFlowResponse>("/api/auth/login", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: (data) => {
      if (isAuthResponse(data)) setTokens(data.accessToken, data.refreshToken, data.user);
    },
  });
}

export function useRegister() {
  const setTokens = useAuthStore((s) => s.setTokens);
  return useMutation({
    mutationFn: (body: RegisterBody) => fetchJson<AuthFlowResponse>("/api/auth/register", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: (data) => {
      if (isAuthResponse(data)) setTokens(data.accessToken, data.refreshToken, data.user);
    },
  });
}

export function useStartOtp() {
  return useMutation({
    mutationFn: (body: StartOtpBody) => fetchJson<AuthFlowResponse>("/api/auth/otp/start", { method: "POST", body: JSON.stringify(body) }),
  });
}

export function useResendOtp() {
  return useMutation({
    mutationFn: (challengeId: string) => fetchJson<AuthFlowResponse>("/api/auth/otp/resend", { method: "POST", body: JSON.stringify({ challengeId }) }),
  });
}

export function useVerifyOtp() {
  const setTokens = useAuthStore((s) => s.setTokens);
  return useMutation({
    mutationFn: (body: VerifyOtpBody) => fetchJson<AuthResponse>("/api/auth/otp/verify", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: (data) => setTokens(data.accessToken, data.refreshToken, data.user),
  });
}

export function useStartPasswordReset() {
  return useMutation({
    mutationFn: (body: PasswordResetStartBody) => fetchJson<AuthFlowResponse>("/api/auth/password/reset/start", { method: "POST", body: JSON.stringify(body) }),
  });
}

export function useCompletePasswordReset() {
  const setTokens = useAuthStore((s) => s.setTokens);
  return useMutation({
    mutationFn: (body: PasswordResetCompleteBody) => fetchJson<AuthResponse>("/api/auth/password/reset/complete", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: (data) => setTokens(data.accessToken, data.refreshToken, data.user),
  });
}

export function useProviderLogin() {
  const setTokens = useAuthStore((s) => s.setTokens);
  return useMutation({
    mutationFn: (body: ProviderAuthBody) => fetchJson<AuthResponse>("/api/auth/provider", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: (data) => setTokens(data.accessToken, data.refreshToken, data.user),
  });
}

export function useOAuthExchange() {
  const setTokens = useAuthStore((s) => s.setTokens);
  return useMutation({
    mutationFn: (body: OAuthExchangeBody) => fetchJson<AuthResponse>("/api/auth/oauth/exchange", { method: "POST", body: JSON.stringify(body) }),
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
