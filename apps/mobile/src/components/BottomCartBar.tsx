import { Pressable, Text, View } from "react-native";
import { router, useSegments } from "expo-router";
import { ShoppingBag } from "lucide-react-native";

import { useCartStore } from "../features/cart/cart.store";
import { formatPrice } from "../lib/formatPrice";
import { shadowCartBar } from "../lib/crossPlatformShadow";
import { hapticTap } from "../lib/haptics";

export default function BottomCartBar() {
  const count = useCartStore((s) => s.getItemCount());
  const draftCount = useCartStore((s) => s.drafts.length);
  const total = useCartStore((s) => s.getTotal());
  const segments = useSegments();

  const path = "/" + segments.join("/");
  if (path.includes("checkout/success")) return null;
  if (!count && !draftCount) return null;

  const label =
    count > 0
      ? `${count} ${count === 1 ? "item" : "items"}`
      : `${draftCount} draft${draftCount === 1 ? "" : "s"}`;

  return (
    <View className="absolute left-4 right-4 bottom-6">
      <Pressable
        onPress={() => {
          hapticTap();
          router.push("/cart");
        }}
        style={shadowCartBar}
        className="rounded-2xl bg-bistro-primary px-4 py-3 flex-row items-center justify-between"
      >
        <View className="flex-row items-center gap-2">
          <ShoppingBag color="#FBF7F2" size={20} strokeWidth={2} />
          <Text className="text-bistro-bg font-semibold text-base">{label}</Text>
        </View>
        {count > 0 ? (
          <Text className="text-bistro-bg font-bold text-base">{formatPrice(total)}</Text>
        ) : (
          <Text className="text-bistro-bg font-semibold text-sm opacity-90">Open</Text>
        )}
      </Pressable>
    </View>
  );
}

