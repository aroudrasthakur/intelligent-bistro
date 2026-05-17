import "../global.css";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Redirect, Stack, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import type { DimensionValue, ViewStyle } from "react-native";
import { ActivityIndicator, Platform, StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { BistroTheme } from "../src/constants/theme";
import BottomCartBar from "../src/components/BottomCartBar";
import AppHeaderRight from "../src/components/AppHeaderRight";
import { useAuthStore } from "../src/features/auth/auth.store";

function headerRight() {
  return <AppHeaderRight />;
}

const qc = new QueryClient({
  defaultOptions: { queries: { retry: 1 } },
});

/**
 * RN Web commonly mounts into a `<div>` with no intrinsic height — `flex:1`
 * descendants collapse unless the chain includes a viewport-bound min-height.
 */
const WEB_MIN_H = "100vh" as DimensionValue;

const webViewport: ViewStyle | undefined =
  Platform.OS === "web"
    ? { flex: 1, minHeight: WEB_MIN_H, width: "100%" }
    : undefined;

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isHydrated } = useAuthStore();
  const segments = useSegments();

  const inAuthGroup = segments[0] === "(auth)";

  if (!isHydrated) {
    return (
      <View
        style={[
          styles.flex,
          webViewport,
          {
            backgroundColor: BistroTheme.bg,
            alignItems: "center",
            justifyContent: "center",
          },
        ]}
      >
        <ActivityIndicator color={BistroTheme.accent} size="large" />
      </View>
    );
  }

  if (!isAuthenticated && !inAuthGroup) {
    return <Redirect href="/(auth)/welcome" />;
  }

  if (isAuthenticated && inAuthGroup) {
    return <Redirect href="/" />;
  }

  return <>{children}</>;
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={[styles.flex, webViewport ?? undefined]}>
      <SafeAreaProvider style={[styles.flex, webViewport ?? undefined]}>
        <QueryClientProvider client={qc}>
          <StatusBar style="dark" />
          <AuthGuard>
            <Stack
              screenOptions={{
                headerStyle: { backgroundColor: BistroTheme.bg },
                headerShadowVisible: false,
                headerTintColor: BistroTheme.primary,
                contentStyle: [styles.flex, { backgroundColor: BistroTheme.bg }, webViewport ?? undefined],
                headerRight,
              }}
            >
              <Stack.Screen name="(auth)" options={{ headerShown: false }} />
              <Stack.Screen name="index" options={{ title: "Virido" }} />
              <Stack.Screen name="cart" options={{ title: "Your cart" }} />
              <Stack.Screen name="assistant" options={{ title: "Virido assistant", presentation: "modal" }} />
              <Stack.Screen name="item/[id]" options={{ title: "Details" }} />
              <Stack.Screen name="settings" options={{ title: "Profile & settings" }} />
              <Stack.Screen
                name="checkout/success"
                options={{
                  title: "Order placed",
                  headerLeft: () => null,
                  headerRight: () => null,
                }}
              />
            </Stack>
            <BottomCartBar />
          </AuthGuard>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
});
