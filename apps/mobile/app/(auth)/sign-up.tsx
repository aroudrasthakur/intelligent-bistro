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
import CountryPhoneInput, {
  COUNTRY_DIAL_OPTIONS,
  formatPhoneForCountry,
  type CountryDialOption,
} from "../../src/components/auth/CountryPhoneInput";
import AuthOtpPanel from "../../src/components/auth/AuthOtpPanel";
import AuthInput from "../../src/components/AuthInput";
import { GoogleG } from "../../src/components/landing/LandingArt";
import { ViridoTheme } from "../../src/constants/theme";
import {
  cleanApiError,
  looksLikeEmail,
  normalizeIdentifier,
  validateIdentifier,
  validatePasswordStrength,
} from "../../src/features/auth/auth.validation";
import {
  isAuthResponse,
  useRegister,
  useResendOtp,
  useVerifyOtp,
} from "../../src/features/auth/useAuth";
import { getApiBaseUrl } from "../../src/lib/api";

const { green, ink, inkSoft, white } = ViridoTheme;

type ContactMode = "email" | "phone";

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

export default function SignUpScreen() {
  const register = useRegister();
  const verifyOtp = useVerifyOtp();
  const resendOtp = useResendOtp();

  const [contactMode, setContactMode] = useState<ContactMode>("email");
  const [country, setCountry] = useState<CountryDialOption>(COUNTRY_DIAL_OPTIONS[0]);
  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [challenge, setChallenge] = useState<AuthChallenge | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    identifier?: string;
    password?: string;
    confirmPassword?: string;
  }>({});

  function validate() {
    const errs: typeof fieldErrors = {};
    const contact = contactMode === "phone" ? formatPhoneForCountry(country, identifier) : identifier;
    const identifierError =
      contactMode === "email"
        ? !identifier.trim()
          ? "Email is required"
          : looksLikeEmail(identifier)
            ? undefined
            : "Enter a valid email address"
        : validateIdentifier(contact);
    const passwordError = validatePasswordStrength(password);
    if (!name.trim() || name.trim().length < 2) errs.name = "Name must be at least 2 characters";
    if (identifierError) errs.identifier = identifierError;
    if (passwordError) errs.password = passwordError;
    if (password !== confirmPassword) errs.confirmPassword = "Passwords do not match";
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit() {
    if (!validate()) return;
    register.mutate(
      {
        name: name.trim(),
        identifier: normalizeIdentifier(
          contactMode === "phone" ? formatPhoneForCountry(country, identifier) : identifier,
        ),
        password,
      },
      {
        onSuccess: (data) => {
          if (!isAuthResponse(data)) setChallenge(data.challenge);
        },
      },
    );
  }

  function switchContactMode(next: ContactMode) {
    if (next !== contactMode) {
      setIdentifier("");
      setFieldErrors((e) => ({ ...e, identifier: undefined }));
    }
    setContactMode(next);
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
        "Sign up unavailable",
        err instanceof Error ? err.message : "Could not start provider sign up.",
      );
    }
  }

  if (challenge) {
    return (
      <ViridoAuthChrome
        mode="sign-up"
        title="Verify your account"
        subtitle="One quick code keeps your Virido account protected."
        footer={(
          <>
            <Text style={styles.footerMuted}>Already verified? </Text>
            <Pressable onPress={() => router.replace("/(auth)/sign-in")} accessibilityRole="link">
              <Text style={styles.footerLink}>Sign In</Text>
            </Pressable>
          </>
        )}
      >
        <AuthOtpPanel
          challenge={challenge}
          title="Enter your verification code"
          submitLabel="Verify and Continue"
          isPending={verifyOtp.isPending}
          error={verifyOtp.isError ? cleanApiError(verifyOtp.error, "Verification failed.") : undefined}
          onSubmit={(code) => verifyOtp.mutate({ challengeId: challenge.challengeId, code })}
          onResend={resendCurrentCode}
          resendPending={resendOtp.isPending}
          onCancel={() => setChallenge(null)}
        />
      </ViridoAuthChrome>
    );
  }

  return (
    <ViridoAuthChrome
      mode="sign-up"
      title="Create your account"
      subtitle="Join Virido with email, phone, Google, or Apple."
      footer={(
        <>
          <Text style={styles.footerMuted}>Already have an account? </Text>
          <Pressable onPress={() => router.replace("/(auth)/sign-in")} accessibilityRole="link">
            <Text style={styles.footerLink}>Sign In</Text>
          </Pressable>
        </>
      )}
    >
      <AuthInput
        label="Full name"
        icon="user"
        placeholder="Enter your full name"
        value={name}
        onChangeText={(t) => {
          setName(t);
          setFieldErrors((e) => ({ ...e, name: undefined }));
        }}
        autoCapitalize="words"
        autoCorrect={false}
        error={fieldErrors.name}
      />

      <View style={styles.contactTabs} accessibilityRole="tablist">
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: contactMode === "email" }}
          onPress={() => switchContactMode("email")}
          style={[styles.contactTab, contactMode === "email" && styles.contactTabActive]}
        >
          <Text style={[styles.contactTabText, contactMode === "email" && styles.contactTabTextActive]}>
            Email
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: contactMode === "phone" }}
          onPress={() => switchContactMode("phone")}
          style={[styles.contactTab, contactMode === "phone" && styles.contactTabActive]}
        >
          <Text style={[styles.contactTabText, contactMode === "phone" && styles.contactTabTextActive]}>
            Phone
          </Text>
        </Pressable>
      </View>

      {contactMode === "phone" ? (
        <CountryPhoneInput
          label="Phone number"
          country={country}
          onCountryChange={setCountry}
          placeholder="Phone number"
          value={identifier}
          onChangeText={(t) => {
            setIdentifier(t);
            setFieldErrors((e) => ({ ...e, identifier: undefined }));
          }}
          autoCapitalize="none"
          autoCorrect={false}
          error={fieldErrors.identifier}
        />
      ) : (
        <AuthInput
          label="Email address"
          icon="mail"
          placeholder="name@example.com"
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
      )}

      <AuthInput
        label="Password"
        icon="lock"
        placeholder="Create a password"
        value={password}
        onChangeText={(t) => {
          setPassword(t);
          setFieldErrors((e) => ({ ...e, password: undefined }));
        }}
        isPassword
        error={fieldErrors.password}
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

      <View style={styles.passwordHint}>
        <Text style={styles.passwordHintText}>Use 8+ characters with upper, lower, and a number.</Text>
      </View>

      {register.isError && (
        <View style={styles.errBanner}>
          <Text style={styles.errBannerText}>
            {cleanApiError(register.error, "Registration failed. Please try again.")}
          </Text>
        </View>
      )}

      <TouchableOpacity
        onPress={handleSubmit}
        disabled={register.isPending}
        activeOpacity={0.88}
        style={[styles.primaryBtn, primaryBtnShadow, register.isPending && styles.primaryBtnDisabled]}
      >
        {register.isPending ? (
          <ActivityIndicator color={white} />
        ) : (
          <Text style={styles.primaryBtnLabel}>Create Account</Text>
        )}
      </TouchableOpacity>

      <Text style={styles.legal}>
        By creating an account you agree to our Terms of Service and Privacy Policy.
      </Text>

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
        onPress={() => switchContactMode("phone")}
      />

      <ViridoSecurityNote />
    </ViridoAuthChrome>
  );
}

const styles = StyleSheet.create({
  contactTabs: {
    flexDirection: "row",
    gap: 8,
    backgroundColor: "rgba(22, 24, 26, 0.06)",
    borderRadius: 14,
    padding: 4,
    marginBottom: 14,
  },
  contactTab: {
    flex: 1,
    minHeight: 40,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  contactTabActive: {
    backgroundColor: white,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOpacity: 0.07,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 3 },
      },
      android: { elevation: 2 },
      web: { boxShadow: "0px 3px 8px rgba(0, 0, 0, 0.08)" },
      default: {},
    }),
  },
  contactTabText: {
    color: inkSoft,
    fontSize: 14,
    fontWeight: "800",
  },
  contactTabTextActive: {
    color: green,
  },
  passwordHint: {
    marginTop: -8,
    marginBottom: 14,
  },
  passwordHintText: {
    color: inkSoft,
    fontSize: 12,
    fontWeight: "600",
    textAlign: "center",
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
    marginTop: 4,
  },
  primaryBtnDisabled: {
    opacity: 0.72,
  },
  primaryBtnLabel: {
    color: white,
    fontSize: 17,
    fontWeight: "700",
  },
  legal: {
    marginTop: 14,
    fontSize: 11.5,
    fontWeight: "500",
    color: inkSoft,
    textAlign: "center",
    lineHeight: 17,
    paddingHorizontal: 4,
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
