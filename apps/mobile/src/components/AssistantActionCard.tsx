import type { AiCartAction } from "@intelligent-bistro/shared";
import { Text, View } from "react-native";

export default function AssistantActionCard({ actions }: { actions: AiCartAction[] }) {
  if (!actions.length) return null;
  const pretty = actions
    .map((a) => {
      switch (a.type) {
        case "ADD_ITEM":
          return `ADD ${a.quantity}× ${a.itemId}`;
        case "REMOVE_ITEM":
          return `REMOVE ${a.itemId}`;
        case "UPDATE_QUANTITY":
          return `QTY ${a.itemId} → ${a.quantity}`;
        case "MODIFY_ITEM":
          return `MODIFY ${a.itemId}`;
        case "CLEAR_CART":
          return "CLEAR CART";
        case "SHOW_CART":
          return "SHOW CART";
        case "CHECKOUT_INTENT":
          return "CHECKOUT";
        case "CLARIFY":
          return "CLARIFY";
        default:
          return "ACTION";
      }
    })
    .join(" · ");

  return (
    <View className="rounded-2xl border border-bistro-sage/40 bg-bistro-card p-3 mb-3">
      <Text className="text-xs text-bistro-muted mb-1">Applied actions</Text>
      <Text className="text-bistro-primary font-semibold text-sm">{pretty}</Text>
    </View>
  );
}

