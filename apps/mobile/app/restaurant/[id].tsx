import { router, useLocalSearchParams } from "expo-router";
import { useLayoutEffect, useMemo } from "react";
import { ScrollView, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";

import MenuCard from "../../src/components/MenuCard";
import SectionHeader from "../../src/components/SectionHeader";
import ErrorState from "../../src/components/ErrorState";
import { LoadingSkeletonCard } from "../../src/components/LoadingSkeleton";
import type { MenuItemDto } from "@virido/shared";
import {
  menuItemsForRestaurant,
  previewForRestaurantId,
  restaurantIndexById,
} from "../../src/features/home/mockRestaurants";
import { useMenu } from "../../src/features/menu/useMenu";
import { iosRubberBandVerticalScrollProps } from "../../src/lib/iosRubberBandScroll";

function finiteRating(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? `${parsed.toFixed(1)} rating` : undefined;
}

export default function RestaurantMenuScreen() {
  const params = useLocalSearchParams<{
    id: string;
    name?: string;
    cuisines?: string;
    rating?: string;
    eta?: string;
    fee?: string;
  }>();
  const { id } = params;
  const navigation = useNavigation();
  const menu = useMenu();
  const preview = previewForRestaurantId(typeof id === "string" ? id : "");
  const liveName = typeof params.name === "string" ? params.name : undefined;
  const title = preview?.name ?? liveName ?? "Restaurant";

  useLayoutEffect(() => {
    navigation.setOptions({ title });
  }, [navigation, title]);

  const itemsForVenue = useMemo(() => {
    const items = menu.data?.items ?? [];
    const idx = restaurantIndexById(typeof id === "string" ? id : "");
    return menuItemsForRestaurant(items, idx);
  }, [menu.data?.items, id]);

  const grouped = useMemo(() => {
    const categories = [...(menu.data?.categories ?? [])].sort((a, b) => a.displayOrder - b.displayOrder);
    const by = new Map<string, MenuItemDto[]>();
    for (const item of itemsForVenue) {
      const arr = by.get(item.categoryId) ?? [];
      arr.push(item);
      by.set(item.categoryId, arr);
    }
    return categories
      .map((c) => ({ id: c.id, name: c.name, items: by.get(c.id) ?? [] }))
      .filter((g) => g.items.length > 0);
  }, [menu.data?.categories, itemsForVenue]);

  const meta = useMemo(() => {
    if (preview) {
      return [
        preview.cuisines,
        `${preview.rating.toFixed(1)} rating`,
        `${preview.etaMin}-${preview.etaMax} min`,
        preview.feeLabel,
      ];
    }

    return [
      typeof params.cuisines === "string" ? params.cuisines : undefined,
      finiteRating(typeof params.rating === "string" ? params.rating : undefined),
      typeof params.eta === "string" ? `${params.eta} min` : undefined,
      typeof params.fee === "string" ? params.fee : undefined,
    ].filter((part): part is string => Boolean(part));
  }, [params.cuisines, params.eta, params.fee, params.rating, preview]);

  if (menu.isLoading) {
    return (
      <View className="flex-1 px-5 pt-4 bg-bistro-bg">
        {[1, 2, 3].map((i) => (
          <LoadingSkeletonCard key={i} />
        ))}
      </View>
    );
  }

  if (menu.isError) {
    const detail =
      menu.error instanceof Error ? menu.error.message : "Could not load the menu. Is the API running on port 4000?";
    return (
      <View className="flex-1 p-5 bg-bistro-bg">
        <ErrorState message={detail} onRetry={() => void menu.refetch()} />
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1 px-5 pt-2 bg-bistro-bg"
      {...iosRubberBandVerticalScrollProps}
      contentContainerStyle={{ paddingBottom: 120 }}
    >
      {meta.length ? (
        <Text className="text-bistro-muted text-sm mb-4" numberOfLines={2}>
          {meta.join(" - ")}
        </Text>
      ) : null}

      <SectionHeader
        title="Menu"
        subtitle="Menus are mocked for the MVP while restaurant discovery uses nearby live data."
      />

      {grouped.map((g) => (
        <View key={g.id} className="mb-6">
          <Text className="text-lg font-bold text-bistro-primary mb-3">{g.name}</Text>
          {g.items.map((item) => (
            <MenuCard key={item.id} item={item} onPress={(it) => router.push(`/item/${it.id}`)} />
          ))}
        </View>
      ))}

      {!itemsForVenue.length ? (
        <Text className="text-bistro-muted text-center py-8">No dishes assigned to this demo venue yet.</Text>
      ) : null}
    </ScrollView>
  );
}
