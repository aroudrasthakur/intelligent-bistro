import type { CartItem } from "@virido/shared";
import { AlertCircle, Trash2 } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { BistroTheme } from "../constants/theme";
import { formatPrice } from "../lib/formatPrice";
import { hapticTap } from "../lib/haptics";
import QuantityStepper from "./QuantityStepper";

/**
 * Outer row styles live in StyleSheet — NativeWind css-interop plus dynamic className on
 * Pressable (and utilities like shadow-* or bg-* with slash opacity) can throw
 * "Couldn't find a navigation context" in Expo Router (nativewind GH issues 1522, 1712).
 */
const styles = StyleSheet.create({
  outer: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    marginBottom: 12,
    backgroundColor: BistroTheme.card,
  },
  borderSelected: { borderColor: BistroTheme.accent },
  borderDefault: { borderColor: BistroTheme.line },
  recentlyUpdated: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 4,
  },
  needsInfoBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(217, 83, 30, 0.1)",
    borderRadius: 9999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginLeft: 8,
  },
});

export default function CartItemRow({
  line,
  onChangeQty,
  onRemove,
  selected,
  recentlyUpdated,
  onSelect,
}: {
  line: CartItem;
  onChangeQty: (cartItemId: string, qty: number) => void;
  onRemove: (cartItemId: string) => void;
  selected?: boolean;
  recentlyUpdated?: boolean;
  onSelect?: (cartItemId: string) => void;
}) {
  const lineUnit = line.unitPrice + line.modifiers.reduce((s, m) => s + m.priceDelta, 0);
  const needsInfo = line.status === "needs_clarification";
  const missing = line.missingFields ?? [];

  return (
    <Pressable
      onPress={
        onSelect
          ? () => {
              hapticTap();
              onSelect(line.cartItemId);
            }
          : undefined
      }
      style={[
        styles.outer,
        selected ? styles.borderSelected : styles.borderDefault,
        recentlyUpdated ? styles.recentlyUpdated : null,
      ]}
    >
      <View className="flex-row items-start justify-between">
        <View className="flex-1 pr-3">
          <View className="flex-row items-center mb-1">
            <Text className="text-bistro-primary font-bold text-base">{line.name}</Text>
            {needsInfo ? (
              <View style={styles.needsInfoBadge}>
                <AlertCircle color="#D9531E" size={12} />
                <Text className="text-bistro-accent text-xs ml-1">Needs info</Text>
              </View>
            ) : null}
          </View>
          {line.modifiers.length ? (
            <Text className="text-bistro-muted text-sm">
              {line.modifiers.map((m) => m.name).join(", ")}
            </Text>
          ) : null}
          {needsInfo && missing.length ? (
            <Text className="text-bistro-accent text-xs mt-1">
              Missing: {missing.join(", ")}
            </Text>
          ) : null}
          <Text className="text-bistro-muted text-sm mt-2">{formatPrice(lineUnit)} each</Text>
        </View>
        <Pressable
          onPress={() => {
            hapticTap();
            onRemove(line.cartItemId);
          }}
          className="p-2"
          hitSlop={8}
        >
          <Trash2 color="#D9531E" size={20} />
        </Pressable>
      </View>
      <View className="flex-row items-center justify-between mt-3">
        <QuantityStepper
          value={line.quantity}
          onChange={(n) => onChangeQty(line.cartItemId, n)}
          min={0}
        />
        <Text className="text-bistro-primary font-bold text-lg">
          {formatPrice(lineUnit * line.quantity)}
        </Text>
      </View>
    </Pressable>
  );
}
