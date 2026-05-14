import { Text, View } from "react-native";
import PrimaryButton from "./PrimaryButton";

export default function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View className="rounded-2xl border border-red-200 bg-white p-4">
      <Text className="text-bistro-primary font-bold mb-2">Something went wrong</Text>
      <Text className="text-bistro-muted mb-3">{message}</Text>
      <PrimaryButton title="Retry" variant="ghost" onPress={onRetry} />
    </View>
  );
}
