import { router } from "expo-router";
import { ChefHat, Sparkles } from "lucide-react-native";
import { useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";

import CategoryPill from "../src/components/CategoryPill";
import EmptyCartState from "../src/components/EmptyCartState";
import ErrorState from "../src/components/ErrorState";
import { LoadingSkeletonCard } from "../src/components/LoadingSkeleton";
import MenuCard from "../src/components/MenuCard";
import SectionHeader from "../src/components/SectionHeader";
import type { MenuItemDto } from "@intelligent-bistro/shared";
import { useMenu } from "../src/features/menu/useMenu";
import { useCartStore } from "../src/features/cart/cart.store";

export default function MenuScreen() {
  const menu = useMenu();
  const [cat, setCat] = useState<string | "all">("all");
  const resetForDemo = useCartStore((s) => s.resetForDemo);

  const categoriesSorted = useMemo(() => [...(menu.data?.categories ?? [])].sort((a, b) => a.displayOrder - b.displayOrder), [menu.data?.categories]);

  const itemsFiltered = useMemo(() => {
    const items = menu.data?.items ?? [];
    const onlyAvail = items.filter((i) => i.isAvailable && (cat === "all" ? true : i.categoryId === cat));
    return onlyAvail;
  }, [menu.data?.items, cat]);

  const grouped = useMemo(() => {
    const by = new Map<string, MenuItemDto[]>();
    for (const item of itemsFiltered) {
      const arr = by.get(item.categoryId) ?? [];
      arr.push(item);
      by.set(item.categoryId, arr);
    }
    const order = [...categoriesSorted].map((c) => c.id);
    return order
      .map((id) => {
        const meta = categoriesSorted.find((c) => c.id === id)!;
        return { id, name: meta.name, items: by.get(id) ?? [] };
      })
      .filter((g) => g.items.length > 0);
  }, [categoriesSorted, itemsFiltered]);

  if (menu.isLoading)
    return (
      <View className="flex-1 px-5 pt-4">
        {[1, 2, 3, 4].map((i) => (
          <LoadingSkeletonCard key={i} />
        ))}
      </View>
    );

  if (menu.isError)
    return (
      <View className="flex-1 p-5">
        <ErrorState message="Could not load the menu." onRetry={() => void menu.refetch()} />
      </View>
    );

  return (
    <View className="flex-1">
      <ScrollView
        className="flex-1 px-5 pt-2"
        refreshControl={<RefreshControl refreshing={menu.isRefetching} onRefresh={() => void menu.refetch()} />}
      >
        <Pressable onLongPress={() => void resetForDemo()}>
          <View className="rounded-3xl bg-bistro-primary p-6 mb-4">
            <View className="flex-row justify-between items-center">
              <View className="flex-1">
                <Text className="text-white/80 mb-2">Tonight at The Bistro</Text>
                <Text className="text-white text-3xl font-extrabold">Seasonal comforts</Text>
                <Text className="text-white/80 mt-2">
                  Elegant plates, handcrafted drinks, and a concierge that listens. Long‑press title to reset the demo cart.
                </Text>
              </View>
              <ChefHat color="#FBF7F2" />
            </View>
          </View>
        </Pressable>

        <SectionHeader title="Browse" subtitle="Tap a chip to filter categories." />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4">
          <CategoryPill label="All" active={cat === "all"} onPress={() => setCat("all")} />
          {categoriesSorted.map((c) => (
            <CategoryPill key={c.id} label={c.name} active={cat === c.id} onPress={() => setCat(c.id)} />
          ))}
        </ScrollView>

        {itemsFiltered.length ? null : (
          <EmptyCartState
            variant="menu"
            title="Nothing in this filter"
            subtitle="Try switching categories or browse the full menu again."
            onBrowse={() => setCat("all")}
          />
        )}

        {grouped.map((g) => (
          <View key={g.id} className="mb-6">
            <Text className="text-lg font-bold text-bistro-primary mb-3">{g.name}</Text>
            {g.items.map((item) => (
              <MenuCard key={item.id} item={item} onPress={(it) => router.push(`/item/${it.id}`)} />
            ))}
          </View>
        ))}

        <View className="h-44" />
      </ScrollView>

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push("/assistant")}
        className="absolute bottom-36 right-5 h-14 w-14 rounded-full bg-bistro-accent items-center justify-center shadow-lg shadow-black/20"
      >
        <Sparkles color="#fff" />
      </Pressable>
    </View>
  );
}
