import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useRef } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { ShieldCheck } from "lucide-react-native";

import ViridoAuthChrome from "../../src/components/auth/ViridoAuthChrome";
import { ViridoTheme } from "../../src/constants/theme";
import { cleanApiError } from "../../src/features/auth/auth.validation";
import { useOAuthExchange } from "../../src/features/auth/useAuth";

const { green, ink, inkSoft } = ViridoTheme;

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default function OAuthCallbackScreen() {
  const params = useLocalSearchParams<{ code?: string | string[]; error?: string | string[] }>();
  const exchange = useOAuthExchange();
  const started = useRef(false);

  const code = useMemo(() => firstParam(params.code), [params.code]);
  const callbackError = useMemo(() => firstParam(params.error), [params.error]);

  useEffect(() => {
    if (started.current || !code || callbackError) return;
    started.current = true;
    exchange.mutate({ code });
  }, [callbackError, code, exchange]);

  const message = callbackError
    ? "Provider sign in was cancelled or could not be completed."
    : exchange.isError
      ? cleanApiError(exchange.error, "Could not finish provider sign in.")
      : "Finishing secure sign in...";

  return (
    <ViridoAuthChrome
      mode="sign-in"
      title="Securing your session"
      subtitle="We are confirming your provider account with Virido."
      footer={(
        <Pressable onPress={() => router.replace("/(auth)/sign-in")} accessibilityRole="link">
          <Text style={styles.footerLink}>Back to Sign In</Text>
        </Pressable>
      )}
    >
      <View style={styles.wrap}>
        <View style={styles.iconCircle}>
          {exchange.isPending || (!exchange.isError && !callbackError) ? (
            <ActivityIndicator color={green} />
          ) : (
            <ShieldCheck size={24} color={green} strokeWidth={2.4} />
          )}
        </View>
        <Text style={styles.title}>{callbackError || exchange.isError ? "Sign in needs attention" : "Almost done"}</Text>
        <Text style={styles.body}>{message}</Text>
      </View>
    </ViridoAuthChrome>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    paddingVertical: 18,
  },
  iconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "rgba(34, 166, 54, 0.1)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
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
    marginTop: 6,
  },
  footerLink: {
    fontSize: 14,
    fontWeight: "800",
    color: green,
  },
});
