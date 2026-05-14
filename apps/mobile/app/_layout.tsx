import "../global.css";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { BistroTheme } from "../src/constants/theme";
import BottomCartBar from "../src/components/BottomCartBar";

const qc = new QueryClient({
  defaultOptions: { queries: { retry: 1 } },
});

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={qc}>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: BistroTheme.bg },
              headerShadowVisible: false,
              headerTintColor: BistroTheme.primary,
              contentStyle: { backgroundColor: BistroTheme.bg },
            }}
          >
            <Stack.Screen name="index" options={{ title: "Intelligent Bistro" }} />
            <Stack.Screen name="cart" options={{ title: "Your cart" }} />
            <Stack.Screen name="assistant" options={{ title: "AI Concierge", presentation: "modal" }} />
            <Stack.Screen name="item/[id]" options={{ title: "Details" }} />
            <Stack.Screen name="checkout/success" options={{ title: "Order placed", headerLeft: () => null }} />
          </Stack>
          <BottomCartBar />
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
