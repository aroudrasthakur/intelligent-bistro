import type { ExpoConfig } from "expo/config";

/**
 * Splash / native chrome colors only. Must match `BistroTheme.bg` in `./src/constants/theme.ts`.
 * Inlined because Expo evaluates `app.config` with Node resolution, which fails to resolve a secondary `./src/.../*.ts` import on Windows.
 */
const BISTRO_BG = "#FBF7F2";

/** API origin for TanStack queries (see apps/mobile/.env.example). Prefer EXPO_PUBLIC_API_BASE_URL — loaded from apps/mobile/.env by Expo CLI. */
const resolvedApiUrl = process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://localhost:4000";

export default (): ExpoConfig => ({
  name: "Intelligent Bistro",
  slug: "intelligent-bistro",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/icon.png",
  userInterfaceStyle: "automatic",
  newArchEnabled: true,
  scheme: "intelligent-bistro",
  splash: {
    image: "./assets/splash-icon.png",
    resizeMode: "contain",
    backgroundColor: BISTRO_BG,
  },
  ios: { supportsTablet: true, bundleIdentifier: "com.example.intelligentbistro" },
  android: {
    adaptiveIcon: {
      foregroundImage: "./assets/adaptive-icon.png",
      backgroundColor: BISTRO_BG,
    },
    package: "com.example.intelligentbistro",
    edgeToEdgeEnabled: true,
  },
  web: { favicon: "./assets/favicon.png", bundler: "metro" },
  experiments: {
    typedRoutes: true,
  },
  plugins: ["expo-router"],
  extra: {
    apiBaseUrl: resolvedApiUrl,
  },
});
