import type { AuthChallenge, AuthProvider } from "@virido/shared";
import { router } from "expo-router";
import * as ExpoLinking from "expo-linking";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Apple, Smartphone } from "lucide-react-native";

import ViridoAuthChrome, {
  ViridoOrDivider,
  ViridoOutlineSocialButton,
  ViridoSecurityNote,
} from "../../src/components/auth/ViridoAuthChrome";
import AuthOtpPanel from "../../src/components/auth/AuthOtpPanel";
import AuthInput from "../../src/components/AuthInput";
import { GoogleG } from "../../src/components/landing/LandingArt";
import { ViridoTheme } from "../../src/constants/theme";
import {
  cleanApiError,
  normalizeIdentifier,
  validateIdentifier,
  validatePasswordStrength,
} from "../../src/features/auth/auth.validation";
import {
  isAuthResponse,
  useCompletePasswordReset,
  useLogin,
  useResendOtp,
  useStartOtp,
  useStartPasswordReset,
  useVerifyOtp,
} from "../../src/features/auth/useAuth";
import { getApiBaseUrl } from "../../src/lib/api";

const { green, ink, inkSoft, white } = ViridoTheme;

type Panel = "password" | "otp-login" | "verify-login" | "reset-start" | "reset-complete";

const primaryBtnShadow = Platform.select({
  ios: {
    shadowColor: green,
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  android: { elevation: 6 },
  web: {
    boxShadow: "0px 6px 16px rgba(34, 166, 54, 0.35)",
  },
  default: {},
});

export default function SignInScreen() {
  const login = useLogin();
  const startOtp = useStartOtp();
  const verifyOtp = useVerifyOtp();
  const resendOtp = useResendOtp();
  const startReset = useStartPasswordReset();
  const completeReset = useCompletePasswordReset();

  const [panel, setPanel] = useState<Panel>("password");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [resetIdentifier, setResetIdentifier] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [challenge, setChallenge] = useState<AuthChallenge | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    identifier?: string;
    password?: string;
    resetIdentifier?: string;
    resetCode?: string;
    newPassword?: string;
    confirmPassword?: string;
  }>({});

  function validatePasswordLogin() {
    const errs: typeof fieldErrors = {};
    const identifierError = validateIdentifier(identifier);
    if (identifierError) errs.identifier = identifierError;
    if (!password) errs.password = "Password is required";
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handlePasswordLogin() {
    if (!validatePasswordLogin()) return;
    login.mutate(
      { identifier: normalizeIdentifier(identifier), password },
      {
        onSuccess: (data) => {
          if (!isAuthResponse(data)) {
            setChallenge(data.challenge);
            setPanel("verify-login");
          }
        },
      },
    );
  }

  function startOtpLogin() {
    const identifierError = validateIdentifier(identifier);
    if (identifierError) {
      setFieldErrors((e) => ({ ...e, identifier: identifierError }));
      return;
    }
    startOtp.mutate(
      { identifier: normalizeIdentifier(identifier), purpose: "login" },
      {
        onSuccess: (data) => {
          if (!isAuthResponse(data)) {
            setChallenge(data.challenge);
            setPanel("verify-login");
          }
        },
      },
    );
  }

  function beginReset() {
    setResetIdentifier(identifier);
    setPanel("reset-start");
    setFieldErrors({});
  }

  function requestReset() {
    const identifierError = validateIdentifier(resetIdentifier);
    if (identifierError) {
      setFieldErrors((e) => ({ ...e, resetIdentifier: identifierError }));
      return;
    }
    startReset.mutate(
      { identifier: normalizeIdentifier(resetIdentifier) },
      {
        onSuccess: (data) => {
          if (!isAuthResponse(data)) {
            setChallenge(data.challenge);
            setPanel("reset-complete");
          }
        },
      },
    );
  }

  function submitReset() {
    const errs: typeof fieldErrors = {};
    const cleanCode = resetCode.replace(/\D/g, "");
    const passwordError = validatePasswordStrength(newPassword);
    if (!/^\d{6}$/.test(cleanCode)) errs.resetCode = "Enter the 6-digit code";
    if (passwordError) errs.newPassword = passwordError;
    if (newPassword !== confirmPassword) errs.confirmPassword = "Passwords do not match";
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0 || !challenge) return;

    completeReset.mutate({
      challengeId: challenge.challengeId,
      code: cleanCode,
      newPassword,
    });
  }

  function resendCurrentCode() {
    if (!challenge) return;
    resendOtp.mutate(challenge.challengeId, {
      onSuccess: (data) => {
        if (!isAuthResponse(data)) setChallenge(data.challenge);
      },
    });
  }

  async function startBrowserOAuth(provider: AuthProvider) {
    try {
      const redirectUri = ExpoLinking.createURL("/oauth-callback");
      const url = `${getApiBaseUrl()}/api/auth/oauth/${provider}/start?redirectUri=${encodeURIComponent(redirectUri)}`;
      await Linking.openURL(url);
    } catch (err) {
      Alert.alert(
        "Sign in unavailable",
        err instanceof Error ? err.message : "Could not start provider sign in.",
      );
    }
  }

  function renderPasswordPanel() {
    return (
      <>
        <AuthInput
          label="Email or phone number"
          icon="mail"
          placeholder="name@example.com or (555) 123-4567"
          value={identifier}
          onChangeText={(t) => {
            setIdentifier(t);
            setFieldErrors((e) => ({ ...e, identifier: undefined }));
          }}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          error={fieldErrors.identifier}
        />

        <AuthInput
          label="Password"
          icon="lock"
          placeholder="Enter your password"
          value={password}
          onChangeText={(t) => {
            setPassword(t);
            setFieldErrors((e) => ({ ...e, password: undefined }));
          }}
          isPassword
          error={fieldErrors.password}
        />

        <View style={styles.inlineActions}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setPanel("otp-login")}
            style={styles.inlineActionHit}
          >
            <Text style={styles.inlineAction}>Use a one-time code</Text>
          </Pressable>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Forgot password"
            onPress={beginReset}
            style={styles.inlineActionHit}
          >
            <Text style={styles.inlineAction}>Forgot Password?</Text>
          </Pressable>
        </View>

        {login.isError && <ErrorBanner message={cleanApiError(login.error, "Sign in failed. Please try again.")} />}

        <PrimaryAction
          label="Sign In"
          pending={login.isPending}
          onPress={handlePasswordLogin}
        />
      </>
    );
  }

  function renderOtpLoginPanel() {
    return (
      <>
        <View style={styles.panelHeader}>
          <Text style={styles.panelTitle}>Sign in with a code</Text>
          <Text style={styles.panelBody}>
            Enter the email or phone number linked to your Virido account.
          </Text>
        </View>
        <AuthInput
          label="Email or phone number"
          icon="phone"
          placeholder="name@example.com or (555) 123-4567"
          value={identifier}
          onChangeText={(t) => {
            setIdentifier(t);
            setFieldErrors((e) => ({ ...e, identifier: undefined }));
          }}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          error={fieldErrors.identifier}
        />
        {startOtp.isError && <ErrorBanner message={cleanApiError(startOtp.error, "Could not send a code.")} />}
        <PrimaryAction
          label="Send Code"
          pending={startOtp.isPending}
          onPress={startOtpLogin}
        />
        <Pressable
          onPress={() => setPanel("password")}
          accessibilityRole="button"
          style={styles.centerAction}
        >
          <Text style={styles.centerActionText}>Use password instead</Text>
        </Pressable>
      </>
    );
  }

  function renderResetStartPanel() {
    return (
      <>
        <View style={styles.panelHeader}>
          <Text style={styles.panelTitle}>Reset your password</Text>
          <Text style={styles.panelBody}>
            We will send a verification code to the email or phone on your account.
          </Text>
        </View>
        <AuthInput
          label="Email or phone number"
          icon="mail"
          placeholder="Where should we send the code?"
          value={resetIdentifier}
          onChangeText={(t) => {
            setResetIdentifier(t);
            setFieldErrors((e) => ({ ...e, resetIdentifier: undefined }));
          }}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          error={fieldErrors.resetIdentifier}
        />
        {startReset.isError && <ErrorBanner message={cleanApiError(startReset.error, "Could not send a reset code.")} />}
        <PrimaryAction
          label="Send Reset Code"
          pending={startReset.isPending}
          onPress={requestReset}
        />
        <Pressable
          onPress={() => setPanel("password")}
          accessibilityRole="button"
          style={styles.centerAction}
        >
          <Text style={styles.centerActionText}>Back to sign in</Text>
        </Pressable>
      </>
    );
  }

  function renderResetCompletePanel() {
    return (
      <>
        <View style={styles.panelHeader}>
          <Text style={styles.panelTitle}>Create a new password</Text>
          <Text style={styles.panelBody}>
            Use the code sent to {challenge?.destinationMasked ?? "your account"}.
          </Text>
        </View>
        <AuthInput
          label="Verification code"
          icon="lock"
          placeholder="000000"
          value={resetCode}
          onChangeText={(t) => {
            setResetCode(t.replace(/\D/g, "").slice(0, 6));
            setFieldErrors((e) => ({ ...e, resetCode: undefined }));
          }}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="one-time-code"
          maxLength={6}
          error={fieldErrors.resetCode}
        />
        <AuthInput
          label="New password"
          icon="lock"
          placeholder="Create a strong password"
          value={newPassword}
          onChangeText={(t) => {
            setNewPassword(t);
            setFieldErrors((e) => ({ ...e, newPassword: undefined }));
          }}
          isPassword
          error={fieldErrors.newPassword}
        />
        <AuthInput
          label="Confirm password"
          icon="lock"
          placeholder="Confirm your password"
          value={confirmPassword}
          onChangeText={(t) => {
            setConfirmPassword(t);
            setFieldErrors((e) => ({ ...e, confirmPassword: undefined }));
          }}
          isPassword
          error={fieldErrors.confirmPassword}
        />
        {completeReset.isError && <ErrorBanner message={cleanApiError(completeReset.error, "Could not reset your password.")} />}
        <PrimaryAction
          label="Reset Password"
          pending={completeReset.isPending}
          onPress={submitReset}
        />
        <Pressable
          onPress={resendCurrentCode}
          disabled={resendOtp.isPending}
          accessibilityRole="button"
          style={styles.centerAction}
        >
          <Text style={styles.centerActionText}>
            {resendOtp.isPending ? "Sending..." : "Resend code"}
          </Text>
        </Pressable>
      </>
    );
  }

  function renderBody() {
    if (panel === "verify-login" && challenge) {
      return (
        <AuthOtpPanel
          challenge={challenge}
          title="Verify this sign in"
          submitLabel="Verify and Sign In"
          isPending={verifyOtp.isPending}
          error={verifyOtp.isError ? cleanApiError(verifyOtp.error, "Verification failed.") : undefined}
          onSubmit={(code) => verifyOtp.mutate({ challengeId: challenge.challengeId, code })}
          onResend={resendCurrentCode}
          resendPending={resendOtp.isPending}
          onCancel={() => {
            setChallenge(null);
            setPanel("password");
          }}
        />
      );
    }
    if (panel === "otp-login") return renderOtpLoginPanel();
    if (panel === "reset-start") return renderResetStartPanel();
    if (panel === "reset-complete") return renderResetCompletePanel();
    return renderPasswordPanel();
  }

  return (
    <ViridoAuthChrome
      mode="sign-in"
      title="Welcome Back!"
      subtitle="Sign in securely with a password, provider account, or one-time code."
      footer={(
        <>
          <Text style={styles.footerMuted}>Don't have an account? </Text>
          <Pressable onPress={() => router.replace("/(auth)/sign-up")} accessibilityRole="link">
            <Text style={styles.footerLink}>Sign Up</Text>
          </Pressable>
        </>
      )}
    >
      {renderBody()}

      {panel === "password" ? (
        <>
          <ViridoOrDivider />

          <ViridoOutlineSocialButton
            label="Continue with Google"
            icon={<GoogleG size={21} />}
            onPress={() => void startBrowserOAuth("google")}
          />
          <ViridoOutlineSocialButton
            label="Continue with Apple"
            icon={<Apple size={21} color={ink} />}
            onPress={() => void startBrowserOAuth("apple")}
          />
          <ViridoOutlineSocialButton
            label="Continue with Phone Number"
            icon={<Smartphone size={21} color={green} strokeWidth={2.2} />}
            onPress={() => setPanel("otp-login")}
          />
        </>
      ) : null}

      <ViridoSecurityNote />
    </ViridoAuthChrome>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <View style={styles.errBanner}>
      <Text style={styles.errBannerText}>{message}</Text>
    </View>
  );
}

function PrimaryAction({
  label,
  pending,
  onPress,
}: {
  label: string;
  pending: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={pending}
      activeOpacity={0.88}
      style={[styles.primaryBtn, primaryBtnShadow, pending && styles.primaryBtnDisabled]}
    >
      {pending ? <ActivityIndicator color={white} /> : <Text style={styles.primaryBtnLabel}>{label}</Text>}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  inlineActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    marginTop: -10,
    marginBottom: 14,
  },
  inlineActionHit: {
    paddingVertical: 4,
  },
  inlineAction: {
    fontSize: 13,
    fontWeight: "800",
    color: green,
  },
  panelHeader: {
    alignItems: "center",
    marginBottom: 16,
  },
  panelTitle: {
    color: ink,
    fontSize: 20,
    fontWeight: "800",
    textAlign: "center",
  },
  panelBody: {
    color: inkSoft,
    fontSize: 13,
    fontWeight: "500",
    lineHeight: 19,
    textAlign: "center",
    marginTop: 6,
  },
  errBanner: {
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  errBannerText: {
    color: "#DC2626",
    fontSize: 13,
    textAlign: "center",
    fontWeight: "500",
  },
  primaryBtn: {
    backgroundColor: green,
    borderRadius: 999,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnDisabled: {
    opacity: 0.72,
  },
  primaryBtnLabel: {
    color: white,
    fontSize: 17,
    fontWeight: "700",
  },
  centerAction: {
    alignSelf: "center",
    paddingHorizontal: 8,
    paddingVertical: 12,
  },
  centerActionText: {
    color: green,
    fontSize: 13,
    fontWeight: "800",
  },
  footerMuted: {
    fontSize: 14,
    fontWeight: "500",
    color: inkSoft,
  },
  footerLink: {
    fontSize: 14,
    fontWeight: "800",
    color: green,
  },
});
