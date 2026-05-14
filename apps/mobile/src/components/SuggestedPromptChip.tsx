import { Pressable, Text } from "react-native";

export default function SuggestedPromptChip({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      className="px-3 py-2 mr-2 mb-2 rounded-full bg-white border border-bistro-line"
    >
      <Text className="text-bistro-primary text-sm">{label}</Text>
    </Pressable>
  );
}
