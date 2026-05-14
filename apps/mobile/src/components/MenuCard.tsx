import type { MenuItemDto } from "@intelligent-bistro/shared";
import { Pressable, Text, View } from "react-native";

import { formatPrice } from "../lib/formatPrice";
import { hapticTap } from "../lib/haptics";
import ImageWithFallback from "./ImageWithFallback";

export default function MenuCard({
  item,
  onPress,
}: {
  item: MenuItemDto;
  onPress: (item: MenuItemDto) => void;
}) {
  return (
    <Pressable
      onPress={() => {
        hapticTap();
        onPress(item);
      }}
      className="mb-3 overflow-hidden rounded-2xl bg-bistro-card border border-bistro-line"
    >
      <View className="flex-row">
        <View className="h-24 w-28 overflow-hidden">
          <ImageWithFallback uri={item.imageUrl} gradient={item.imageGradient} />
        </View>
        <View className="flex-1 p-3">
          <Text className="text-bistro-primary font-semibold text-base mb-1" numberOfLines={2}>
            {item.name}
          </Text>
          <Text className="text-bistro-muted text-sm mb-2" numberOfLines={2}>
            {item.description}
          </Text>
          <Text className="text-bistro-accent font-bold">{formatPrice(item.price)}</Text>
        </View>
      </View>
    </Pressable>
  );
}
