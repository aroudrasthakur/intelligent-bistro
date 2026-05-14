import { Pressable, Text } from "react-native";

export default function CategoryPill({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className={
        active
          ? "px-4 py-2 rounded-full bg-bistro-primary mr-2"
          : "px-4 py-2 rounded-full bg-bistro-card border border-bistro-line mr-2"
      }
    >
      <Text className={active ? "text-bistro-bg font-semibold" : "text-bistro-primary font-medium"}>
        {label}
      </Text>
    </Pressable>
  );
}
