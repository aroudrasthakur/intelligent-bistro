import { Platform } from "react-native";
import * as Haptics from "expo-haptics";

/**
 * Lightweight selection haptic. No-op on web (the API is undefined there and
 * some browsers warn). Always swallowed if the device lacks the Taptic Engine
 * or Android vibrator permission.
 */
export function hapticTap() {
  if (Platform.OS === "web") return;
  void Haptics.selectionAsync().catch(() => {});
}
