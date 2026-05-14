import type { CartItem, PlaceOrderResponse } from "@intelligent-bistro/shared";

export function fakerOrder(cart: CartItem[]): PlaceOrderResponse {
  const orderId = `IB-${Date.now().toString(36).toUpperCase()}`;
  const eta = "15–25 min";
  const sub = cart.reduce(
    (s, c) =>
      s + c.quantity * (c.unitPrice + c.modifiers.reduce((t, m) => t + m.priceDelta, 0)),
    0,
  );
  return {
    orderId,
    eta,
    summary: {
      itemCount: cart.reduce((n, c) => n + c.quantity, 0),
      subtotal: Number(sub.toFixed(2)),
    },
  };
}
