import { router, useLocalSearchParams } from "expo-router";
import type { ModifierGroupDto, MenuItemDto, ModifierOptionDto } from "@virido/shared";
import { useEffect, useMemo, useState } from "react";
import { ScrollView, Text, View } from "react-native";

import ImageWithFallback from "../../src/components/ImageWithFallback";
import ModifierSelector, { selectedOptionsFromState } from "../../src/components/ModifierSelector";
import PrimaryButton from "../../src/components/PrimaryButton";
import QuantityStepper from "../../src/components/QuantityStepper";
import SectionHeader from "../../src/components/SectionHeader";
import { useCartStore } from "../../src/features/cart/cart.store";
import { useMenu } from "../../src/features/menu/useMenu";
import { formatPrice } from "../../src/lib/formatPrice";
import { iosRubberBandVerticalScrollProps } from "../../src/lib/iosRubberBandScroll";

function emptySelection(groups: ModifierGroupDto[]) {
  const next: Record<string, string[]> = {};
  for (const g of groups) {
    if (g.required && g.maxSelect <= 1 && g.options.length)
      next[g.id] = [g.options[0]!.id];
    else next[g.id] = [];
  }
  return next;
}

export default function ItemDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const menu = useMenu();
  const addItem = useCartStore((s) => s.addItem);

  const item: MenuItemDto | undefined = useMemo(
    () => menu.data?.items.find((x) => x.id === id),
    [menu.data?.items, id],
  );

  const groups: ModifierGroupDto[] = item?.modifierGroups ?? [];

  const [qty, setQty] = useState(1);
  const [selected, setSelected] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (!item) return;
    setSelected(emptySelection(item.modifierGroups));
    setQty(1);
  }, [item?.id]);

  const optionSelection: ModifierOptionDto[] = selectedOptionsFromState(groups, selected);
  const unit = item ? item.price + optionSelection.reduce((s, m) => s + m.priceDelta, 0) : 0;

  if (menu.isLoading)
    return (
      <View className="flex-1 px-5 pt-6">
        <Text className="text-bistro-muted">Loading...</Text>
      </View>
    );

  if (!item)
    return (
      <View className="flex-1 px-5 pt-6">
        <Text className="text-bistro-primary font-bold mb-3">Could not find item</Text>
        <PrimaryButton title="Back to menu" onPress={() => router.back()} />
      </View>
    );

  return (
    <ScrollView className="flex-1 bg-bistro-bg" {...iosRubberBandVerticalScrollProps}>
      <View className="h-64 bg-black">
        <ImageWithFallback uri={item.imageUrl} gradient={item.imageGradient} />
      </View>
      <View className="p-5 -mt-10">
        <View className="rounded-3xl bg-bistro-card border border-bistro-line p-5">
          <Text className="text-3xl font-extrabold text-bistro-primary mb-2">{item.name}</Text>
          <Text className="text-bistro-muted text-base mb-5">{item.description}</Text>

          <View className="flex-row justify-between items-center mb-5">
            <Text className="text-2xl font-bold text-bistro-accent">{formatPrice(unit)}</Text>
            <QuantityStepper value={qty} onChange={setQty} />
          </View>

          <SectionHeader title="Make it yours" />
          <ModifierSelector groups={groups} selected={selected} onChange={setSelected} />

          <View className="h-6" />

          <PrimaryButton
            title={`Add  ${formatPrice(unit * qty)}`}
            onPress={() => {
              addItem(item, optionSelection, qty);
              router.back();
            }}
          />

          <View className="h-10" />
        </View>
      </View>
    </ScrollView>
  );
}
