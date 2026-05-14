import type { CartItem } from "@intelligent-bistro/shared";
import { Trash2 } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { formatPrice } from "../lib/formatPrice";
import { hapticTap } from "../lib/haptics";
import QuantityStepper from "./QuantityStepper";

export default function CartItemRow({
  line,
  onChangeQty,
  onRemove,
}: {
  line: CartItem;
  onChangeQty: (cartItemId: string, qty: number) => void;
  onRemove: (cartItemId: string) => void;
}) {
  const lineUnit = line.unitPrice + line.modifiers.reduce((s, m) => s + m.priceDelta, 0);
  return (
    <View className="rounded-2xl bg-bistro-card border border-bistro-line p-3 mb-3">
      <View className="flex-row items-start justify-between">
        <View className="flex-1 pr-3">
          <Text className="text-bistro-primary font-bold text-base mb-1">{line.name}</Text>
          {line.modifiers.length ? (
            <Text className="text-bistro-muted text-sm">
              {line.modifiers.map((m) => m.name).join(", ")}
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
    </View>
  );
}
