import type { AuthChallenge } from "@virido/shared";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { ShieldCheck } from "lucide-react-native";

import { ViridoTheme } from "../../constants/theme";
import AuthInput from "../AuthInput";

const { green, ink, inkSoft, white } = ViridoTheme;

const primaryBtnShadow = Platform.select({
  ios: {
    shadowColor: green,
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  android: { elevation: 6 },
  web: { boxShadow: "0px 6px 16px rgba(34, 166, 54, 0.35)" },
  default: {},
});

type AuthOtpPanelProps = {
  challenge: AuthChallenge;
  title: string;
  submitLabel: string;
  isPending: boolean;
  error?: string;
  onSubmit: (code: string) => void;
  onResend?: () => void;
  resendPending?: boolean;
  onCancel?: () => void;
};

export default function AuthOtpPanel({
  challenge,
  title,
  submitLabel,
  isPending,
  error,
  onSubmit,
  onResend,
  resendPending,
  onCancel,
}: AuthOtpPanelProps) {
  const [code, setCode] = useState("");
  const [fieldError, setFieldError] = useState<string | undefined>();

  const expiryText = useMemo(() => {
    const expiresAt = new Date(challenge.expiresAt).getTime();
    const minutes = Math.max(1, Math.ceil((expiresAt - Date.now()) / 60_000));
    return `${minutes} min`;
  }, [challenge.expiresAt]);

  function submit() {
    const clean = code.replace(/\D/g, "");
    if (!/^\d{6}$/.test(clean)) {
      setFieldError("Enter the 6-digit code");
      return;
    }
    onSubmit(clean);
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.iconCircle}>
        <ShieldCheck size={24} color={green} strokeWidth={2.4} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>
        We sent a 6-digit code to {challenge.destinationMasked}. It expires in {expiryText}.
      </Text>

      <AuthInput
        label="Verification code"
        icon="lock"
        placeholder="000000"
        value={code}
        onChangeText={(t) => {
          setCode(t.replace(/\D/g, "").slice(0, 6));
          setFieldError(undefined);
        }}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        error={fieldError}
        maxLength={6}
      />

      {!!error && (
        <View style={styles.errBanner}>
          <Text style={styles.errBannerText}>{error}</Text>
        </View>
      )}

      <TouchableOpacity
        onPress={submit}
        disabled={isPending}
        activeOpacity={0.88}
        style={[styles.primaryBtn, primaryBtnShadow, isPending && styles.disabled]}
      >
        {isPending ? <ActivityIndicator color={white} /> : <Text style={styles.primaryLabel}>{submitLabel}</Text>}
      </TouchableOpacity>

      <View style={styles.actionsRow}>
        {onResend ? (
          <Pressable
            onPress={onResend}
            disabled={resendPending}
            accessibilityRole="button"
            style={styles.textAction}
          >
            <Text style={[styles.actionText, resendPending && styles.actionMuted]}>
              {resendPending ? "Sending..." : "Resend code"}
            </Text>
          </Pressable>
        ) : null}
        {onCancel ? (
          <Pressable onPress={onCancel} accessibilityRole="button" style={styles.textAction}>
            <Text style={styles.cancelText}>Use another method</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 4,
  },
  iconCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "rgba(34, 166, 54, 0.1)",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 8,
  },
  title: {
    color: ink,
    fontSize: 20,
    fontWeight: "800",
    textAlign: "center",
  },
  body: {
    color: inkSoft,
    fontSize: 13,
    fontWeight: "500",
    lineHeight: 19,
    textAlign: "center",
    marginBottom: 16,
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
  disabled: {
    opacity: 0.72,
  },
  primaryLabel: {
    color: white,
    fontSize: 17,
    fontWeight: "700",
  },
  actionsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 12,
    marginTop: 12,
  },
  textAction: {
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  actionText: {
    color: green,
    fontSize: 13,
    fontWeight: "800",
  },
  actionMuted: {
    color: inkSoft,
  },
  cancelText: {
    color: inkSoft,
    fontSize: 13,
    fontWeight: "700",
  },
});
