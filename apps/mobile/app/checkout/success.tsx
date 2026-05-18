import { router, useLocalSearchParams } from "expo-router";
import { PartyPopper } from "lucide-react-native";
import { ScrollView, Text, View } from "react-native";

import PrimaryButton from "../../src/components/PrimaryButton";
import { formatPrice } from "../../src/lib/formatPrice";
import { iosRubberBandVerticalScrollProps } from "../../src/lib/iosRubberBandScroll";

export default function CheckoutSuccessScreen() {
  const p = useLocalSearchParams<{ orderId: string; eta: string; itemCount: string; subtotal: string }>();

  return (
    <ScrollView
      className="flex-1 px-6 pt-6 bg-bistro-bg"
      contentContainerStyle={{ paddingBottom: 48 }}
      {...iosRubberBandVerticalScrollProps}
    >
      <View className="items-center mb-8">
        <View className="h-16 w-16 rounded-full bg-bistro-sage/30 items-center justify-center mb-4">
          <PartyPopper color="#2F5F4F" size={32} />
        </View>
        <Text className="text-2xl font-extrabold text-bistro-primary text-center mb-2">You're all set!</Text>
        <Text className="text-bistro-muted text-center text-base leading-6">
          The kitchen is prepping your dishes. Estimated ready window: {"\n"}
          <Text className="text-bistro-primary font-semibold">{p.eta ?? "Soon"}</Text>
        </Text>
      </View>

      <View className="rounded-3xl bg-bistro-card border border-bistro-line p-5 mb-8">
        <Text className="text-xs uppercase tracking-wide text-bistro-muted mb-1">Confirmation</Text>
        <Text className="text-xl font-bold text-bistro-accent mb-4">{p.orderId ?? "—"}</Text>
        <View className="flex-row justify-between mb-2">
          <Text className="text-bistro-muted">Items</Text>
          <Text className="text-bistro-primary font-semibold">{p.itemCount ?? "—"}</Text>
        </View>
        <View className="flex-row justify-between">
          <Text className="text-bistro-muted">Subtotal</Text>
          <Text className="text-bistro-primary font-semibold">
            {typeof p.subtotal === "string" ? formatPrice(Number(p.subtotal)) : "—"}
          </Text>
        </View>
      </View>

      <PrimaryButton title="Back to menu" onPress={() => router.replace("/")} />
    </ScrollView>
  );
}
