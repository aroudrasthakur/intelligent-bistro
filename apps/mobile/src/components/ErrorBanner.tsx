import { AlertCircle, X } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { BistroTheme } from "../constants/theme";

export default function ErrorBanner({
  message,
  onRetry,
  onDismiss,
}: {
  message: string;
  onRetry?: () => void;
  onDismiss: () => void;
}) {
  return (
    <View
      accessibilityRole="alert"
      className="flex-row items-start gap-2 rounded-xl border border-bistro-tomato/40 bg-bistro-tomato/10 px-3 py-2 mb-2"
    >
      <AlertCircle color={BistroTheme.accent} size={18} />
      <Text className="flex-1 text-bistro-primary text-sm" numberOfLines={4}>
        {message}
      </Text>
      {onRetry ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Retry"
          onPress={onRetry}
          className="px-2 py-0.5 rounded-md bg-bistro-primary"
        >
          <Text className="text-bistro-bg text-xs font-semibold">Retry</Text>
        </Pressable>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Dismiss error"
        onPress={onDismiss}
        hitSlop={8}
      >
        <X color={BistroTheme.muted} size={16} />
      </Pressable>
    </View>
  );
}
