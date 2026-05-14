import { Minus, Plus } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { hapticTap } from "../lib/haptics";

export default function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 20,
}: {
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
}) {
  return (
    <View className="flex-row items-center rounded-full border border-bistro-line bg-bistro-card">
      <Pressable
        disabled={value <= min}
        onPress={() => {
          hapticTap();
          onChange(Math.max(min, value - 1));
        }}
        className="p-3"
      >
        <Minus color="#1F1A17" size={18} />
      </Pressable>
      <Text className="px-3 text-bistro-primary font-semibold min-w-[28px] text-center">{value}</Text>
      <Pressable
        disabled={value >= max}
        onPress={() => {
          hapticTap();
          onChange(Math.min(max, value + 1));
        }}
        className="p-3"
      >
        <Plus color="#1F1A17" size={18} />
      </Pressable>
    </View>
  );
}
