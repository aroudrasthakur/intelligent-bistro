import type { ExpoConfig } from "expo/config";

/**
 * Splash / native chrome colors only. Must match BistroTheme.bg in src/constants/theme.ts.
 * Inlined because Expo evaluates app.config with Node resolution on Windows.
 */
const VIRIDO_BG = "#FBF7F2";

/** API origin for TanStack queries. Prefer EXPO_PUBLIC_API_BASE_URL from apps/mobile/.env. */
const resolvedApiUrl = process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://localhost:4000";

if (resolvedApiUrl.includes(":8081")) {
  console.warn(
    "[Virido] EXPO_PUBLIC_API_BASE_URL points at port 8081 (Expo Metro). The REST API runs on port 4000; set e.g. http://YOUR_LAN_IP:4000 or the menu will load HTML instead of JSON.",
  );
}

/** Substitute this machine host for localhost when Expo tunnel hostUri is not LAN-routable. */
const apiDevSubstitutionHost = process.env.EXPO_PUBLIC_API_DEV_HOST?.trim() || undefined;

export default (): ExpoConfig => ({
  name: "Virido",
  slug: "virido",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/icon.png",
  userInterfaceStyle: "automatic",
  newArchEnabled: true,
  scheme: "virido",
  splash: {
    image: "./assets/icon.png",
    resizeMode: "contain",
    backgroundColor: VIRIDO_BG,
  },
  ios: {
    supportsTablet: true,
    bundleIdentifier: "com.virido.app",
    infoPlist: {
      NSLocationWhenInUseUsageDescription: "Virido uses your location to find nearby restaurants.",
    },
  },
  android: {
    adaptiveIcon: {
      foregroundImage: "./assets/icon.png",
      backgroundColor: VIRIDO_BG,
    },
    package: "com.virido.app",
    edgeToEdgeEnabled: true,
    permissions: ["ACCESS_COARSE_LOCATION", "ACCESS_FINE_LOCATION"],
  },
  web: { favicon: "./assets/icon.png", bundler: "metro" },
  experiments: {
    typedRoutes: true,
  },
  plugins: ["expo-router"],
  extra: {
    apiBaseUrl: resolvedApiUrl,
    ...(apiDevSubstitutionHost ? { apiDevSubstitutionHost } : {}),
  },
});
