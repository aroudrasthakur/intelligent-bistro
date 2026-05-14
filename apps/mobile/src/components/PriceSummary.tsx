import { Text, View } from "react-native";

import { formatPrice } from "../lib/formatPrice";

export default function PriceSummary({
  subtotal,
  tax,
  total,
}: {
  subtotal: number;
  tax: number;
  total: number;
}) {
  return (
    <View className="rounded-2xl bg-bistro-card border border-bistro-line p-4 mb-4">
      <View className="flex-row justify-between mb-2">
        <Text className="text-bistro-muted">Subtotal</Text>
        <Text className="text-bistro-primary font-semibold">{formatPrice(subtotal)}</Text>
      </View>
      <View className="flex-row justify-between mb-2">
        <Text className="text-bistro-muted">Tax (8.5%)</Text>
        <Text className="text-bistro-primary font-semibold">{formatPrice(tax)}</Text>
      </View>
      <View className="h-px bg-bistro-line my-2" />
      <View className="flex-row justify-between">
        <Text className="text-bistro-primary font-bold text-lg">Total</Text>
        <Text className="text-bistro-primary font-bold text-lg">{formatPrice(total)}</Text>
      </View>
    </View>
  );
}
