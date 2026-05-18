import { Platform, type ViewStyle } from "react-native";

/**
 * Tailwind-style shadows via NativeWind compile to legacy `shadow*` props on web,
 * which triggers RN Web deprecation warnings. Use these instead of `shadow-*`
 * classes where that matters.
 */
export const shadowCartBar: ViewStyle = Platform.select<ViewStyle>({
  ios: {
    shadowColor: "#000",
    shadowOpacity: 0.22,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  android: { elevation: 10 },
  web: {
    boxShadow:
      "0 10px 25px -5px rgba(0, 0, 0, 0.2), 0 8px 10px -6px rgba(0, 0, 0, 0.15)",
  },
  default: {},
}) ?? {};

export const shadowMenuPanel: ViewStyle = Platform.select<ViewStyle>({
  ios: {
    shadowColor: "#000",
    shadowOpacity: 0.16,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
  },
  android: { elevation: 12 },
  web: {
    boxShadow:
      "0 12px 28px -8px rgba(0, 0, 0, 0.18), 0 6px 12px -6px rgba(0, 0, 0, 0.12)",
  },
  default: {},
}) ?? {};

export const shadowFab: ViewStyle = Platform.select<ViewStyle>({
  ios: {
    shadowColor: "#000",
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  android: { elevation: 10 },
  web: {
    boxShadow: "0 10px 22px -4px rgba(0, 0, 0, 0.22)",
  },
  default: {},
}) ?? {};
