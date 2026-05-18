import type { CartValidationResponse, PlaceOrderResponse } from "@virido/shared";
import { router } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";

import CartItemRow from "../src/components/CartItemRow";
import EmptyCartState from "../src/components/EmptyCartState";
import PriceSummary from "../src/components/PriceSummary";
import PrimaryButton from "../src/components/PrimaryButton";
import type { DraftCart } from "../src/features/cart/cart.store";
import { useCartStore } from "../src/features/cart/cart.store";
import { useMenu } from "../src/features/menu/useMenu";
import { fetchJson } from "../src/lib/api";
import { iosRubberBandVerticalScrollProps } from "../src/lib/iosRubberBandScroll";

function draftLineUnits(d: DraftCart): number {
  return d.items.reduce((sum, line) => sum + line.quantity, 0);
}

export default function CartScreen() {
  const menuQuery = useMenu();
  const menu = menuQuery.data?.items ?? [];

  const items = useCartStore((s) => s.items);
  const drafts = useCartStore((s) => s.drafts);
  const removeItemByCartId = useCartStore((s) => s.removeItemByCartId);
  const updateQuantityByCartId = useCartStore((s) => s.updateQuantityByCartId);
  const getSubtotal = useCartStore((s) => s.getSubtotal);
  const getTax = useCartStore((s) => s.getTax);
  const getTotal = useCartStore((s) => s.getTotal);
  const clearCart = useCartStore((s) => s.clearCart);
  const createEmptyDraft = useCartStore((s) => s.createEmptyDraft);
  const saveActiveAsDraft = useCartStore((s) => s.saveActiveAsDraft);
  const activateDraft = useCartStore((s) => s.activateDraft);
  const deleteDraft = useCartStore((s) => s.deleteDraft);
  const selectedCartItemId = useCartStore((s) => s.selectedCartItemId);
  const selectCartItem = useCartStore((s) => s.selectCartItem);
  const clearSelection = useCartStore((s) => s.clearSelection);
  const recentlyUpdated = useCartStore((s) => s.recentlyUpdated);
  const getCheckoutReady = useCartStore((s) => s.getCheckoutReady);

  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const checkoutReady = getCheckoutReady();
  const incomplete = items.filter((l) => l.status === "needs_clarification");

  async function placeOrder() {
    setErr(null);
    if (!items.length) return;
    if (!checkoutReady) {
      setErr(
        `Some items still need a choice: ${incomplete
          .map((l) => `${l.name} (${(l.missingFields ?? []).join(", ")})`)
          .join("; ")}`,
      );
      return;
    }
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

  function confirmDeleteDraft(d: DraftCart) {
    Alert.alert("Delete draft?", `"${d.title}" will be removed.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => deleteDraft(d.id),
      },
    ]);
  }

  if (!items.length && !drafts.length)
    return (
      <View className="flex-1 px-5 pt-4">
        <EmptyCartState variant="cart" onBrowse={() => router.back()} browseLabel="Back to menu" />
      </View>
    );

  return (
    <View className="flex-1">
      <ScrollView
        className="flex-1 px-5 pt-4"
        contentContainerStyle={{ paddingBottom: 140 }}
        {...iosRubberBandVerticalScrollProps}
      >
        {!items.length && drafts.length ? (
          <Text className="text-bistro-muted mb-4">
            Your cart is empty. Use a draft below or add items from the menu.
          </Text>
        ) : null}

        {items.length ? (
          <>
            <Text className="text-bistro-primary font-bold text-lg mb-2">Current order</Text>
            <Text className="text-bistro-muted mb-4">
              Tap an item to focus it for Virido, then ask for changes in chat.
            </Text>

            {items.map((line) => (
              <CartItemRow
                key={line.cartItemId}
                line={line}
                onChangeQty={updateQuantityByCartId}
                onRemove={removeItemByCartId}
                selected={selectedCartItemId === line.cartItemId}
                recentlyUpdated={Boolean(recentlyUpdated[line.cartItemId])}
                onSelect={(id) =>
                  selectedCartItemId === id ? clearSelection() : selectCartItem(id)
                }
              />
            ))}

            <PriceSummary subtotal={getSubtotal()} tax={getTax()} total={getTotal()} />

            {!checkoutReady && incomplete.length ? (
              <Text className="text-bistro-accent text-sm mb-3">
                Finish customizing: {incomplete.map((l) => l.name).join(", ")}
              </Text>
            ) : null}

            {err ? <Text className="text-red-700 mb-3">{err}</Text> : null}

            <PrimaryButton
              title={busy ? "Placing order…" : checkoutReady ? "Place order" : "Finish customizing"}
              onPress={() => void placeOrder()}
              disabled={busy || !checkoutReady}
            />

            <View className="h-3" />

            <PrimaryButton title="Save order as draft" variant="ghost" onPress={() => saveActiveAsDraft()} />
          </>
        ) : null}

        {drafts.length ? (
          <>
            <Text
              className={`text-bistro-primary font-bold text-lg mb-2 ${items.length ? "mt-8" : ""}`}
            >
              Draft carts
            </Text>
            <Text className="text-bistro-muted text-sm mb-3">
              Drafts are saved on this device. Load one into your active cart anytime.
            </Text>

            {drafts.map((d) => (
              <View
                key={d.id}
                className="mb-3 rounded-2xl border border-bistro-line bg-bistro-card px-4 py-3"
              >
                <Text className="text-bistro-primary font-semibold">{d.title}</Text>
                <Text className="text-bistro-muted text-sm mb-3">
                  {draftLineUnits(d)} {draftLineUnits(d) === 1 ? "item" : "items"}
                </Text>
                <View className="flex-row gap-2">
                  <Pressable
                    className="flex-1 rounded-xl bg-bistro-primary py-2.5 items-center active:opacity-90"
                    onPress={() => activateDraft(d.id, menu)}
                  >
                    <Text className="text-bistro-bg font-semibold text-sm">Use draft</Text>
                  </Pressable>
                  <Pressable
                    className="flex-1 rounded-xl border border-bistro-line py-2.5 items-center active:bg-black/5"
                    onPress={() => confirmDeleteDraft(d)}
                  >
                    <Text className="text-bistro-accent font-semibold text-sm">Delete</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </>
        ) : null}

        <View className="mt-6">
          <PrimaryButton title="New empty draft" variant="ghost" onPress={() => createEmptyDraft()} />
        </View>
      </ScrollView>
    </View>
  );
}
