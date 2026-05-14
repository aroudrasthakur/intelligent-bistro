import type { CartValidationResponse, PlaceOrderResponse } from "@intelligent-bistro/shared";
import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";

import CartItemRow from "../src/components/CartItemRow";
import EmptyCartState from "../src/components/EmptyCartState";
import PriceSummary from "../src/components/PriceSummary";
import PrimaryButton from "../src/components/PrimaryButton";
import { useCartStore } from "../src/features/cart/cart.store";
import { fetchJson } from "../src/lib/api";

export default function CartScreen() {  const items = useCartStore((s) => s.items);
  const removeItemByCartId = useCartStore((s) => s.removeItemByCartId);
  const updateQuantityByCartId = useCartStore((s) => s.updateQuantityByCartId);
  const getSubtotal = useCartStore((s) => s.getSubtotal);
  const getTax = useCartStore((s) => s.getTax);
  const getTotal = useCartStore((s) => s.getTotal);
  const clearCart = useCartStore((s) => s.clearCart);

  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function placeOrder() {
    setErr(null);
    if (!items.length) return;
    setBusy(true);
    try {
      const validation = await fetchJson<CartValidationResponse>("/api/cart/validate", {
        method: "POST",
        body: JSON.stringify({ cart: items }),
      });
      if (!validation.valid)
        throw new Error(validation.errors.join(" ") || "Your cart cannot be fulfilled right now.");

      const payloadCart = validation.normalizedCart?.length ? validation.normalizedCart : items;

      const order = await fetchJson<PlaceOrderResponse>("/api/orders", {
        method: "POST",
        body: JSON.stringify({ cart: payloadCart }),
      });

      clearCart();

      router.replace({
        pathname: "/checkout/success",
        params: {
          orderId: order.orderId,
          eta: order.eta,
          itemCount: String(order.summary.itemCount),
          subtotal: String(order.summary.subtotal),
        },
      });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not complete checkout.");
    } finally {
      setBusy(false);
    }
  }

  if (!items.length)
    return (
      <View className="flex-1 px-5 pt-4">
        <EmptyCartState variant="cart" onBrowse={() => router.back()} browseLabel="Back to menu" />
      </View>
    );

  return (
    <View className="flex-1">
      <ScrollView className="flex-1 px-5 pt-4" contentContainerStyle={{ paddingBottom: 140 }}>
        <Text className="text-bistro-muted mb-4">Review your picks and tap place order.</Text>

        {items.map((line) => (
          <CartItemRow
            key={line.cartItemId}
            line={line}
            onChangeQty={updateQuantityByCartId}
            onRemove={removeItemByCartId}
          />
        ))}

        <PriceSummary subtotal={getSubtotal()} tax={getTax()} total={getTotal()} />

        {err ? <Text className="text-red-700 mb-3">{err}</Text> : null}

        <PrimaryButton title={busy ? "Placing order…" : "Place order"} onPress={() => void placeOrder()} disabled={busy} />
      </ScrollView>
    </View>
  );
}
