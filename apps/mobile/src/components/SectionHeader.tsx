import { Text, View } from "react-native";

export default function SectionHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View className="mb-3">
      <Text className="text-bistro-primary text-xl font-bold">{title}</Text>
      {subtitle ? <Text className="text-bistro-muted mt-1">{subtitle}</Text> : null}
    </View>
  );
}
