import { Heart } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import type { HomeRestaurantPreview } from "../../features/home/mockRestaurants";
import ImageWithFallback from "../ImageWithFallback";
import { BistroTheme, ViridoTheme } from "../../constants/theme";
import { hapticTap } from "../../lib/haptics";

type Props = {
  restaurant: HomeRestaurantPreview;
  onPress: () => void;
};

export default function RestaurantPreviewCard({ restaurant, onPress }: Props) {
  return (
    <Pressable
      onPress={() => {
        hapticTap();
        onPress();
      }}
      className="mb-4 overflow-hidden rounded-2xl bg-bistro-card border border-bistro-line active:opacity-95"
    >
      <View className="flex-row">
        <View className="h-[104px] w-[104px] overflow-hidden rounded-l-2xl">
          <ImageWithFallback uri={restaurant.photoUrl ?? null} gradient={restaurant.imageGradient} />
        </View>
        <View className="flex-1 p-3 justify-between">
          <View className="flex-row justify-between items-start gap-2">
            <View className="flex-1">
              <Text className="text-bistro-primary font-bold text-base" numberOfLines={1}>
                {restaurant.name}
              </Text>
              <Text className="text-bistro-muted text-xs mt-0.5" numberOfLines={2}>
                {restaurant.cuisines}
              </Text>
            </View>
            <Pressable
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Favorite"
              onPress={(e) => {
                e.stopPropagation?.();
                hapticTap();
              }}
            >
              <Heart size={22} color={BistroTheme.muted} strokeWidth={2} />
            </Pressable>
          </View>
          <View className="flex-row flex-wrap items-center gap-x-2 gap-y-1 mt-2">
            <Text className="text-bistro-primary text-xs font-semibold">
              {"\u2605"} {restaurant.rating.toFixed(1)}
            </Text>
            <Text className="text-bistro-muted text-xs">
              {restaurant.etaMin}-{restaurant.etaMax} min
            </Text>
            <Text className="text-bistro-muted text-xs">{restaurant.feeLabel}</Text>
            {typeof restaurant.distanceMiles === "number" ? (
              <Text className="text-bistro-muted text-xs">{restaurant.distanceMiles.toFixed(1)} mi</Text>
            ) : null}
          </View>
          {restaurant.promo ? (
            <View className="self-start mt-2 px-2 py-1 rounded-lg" style={{ backgroundColor: ViridoTheme.greenSoft }}>
              <Text className="text-xs font-bold" style={{ color: ViridoTheme.greenDeep }}>
                {restaurant.promo}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}
