import type { AiCartAction } from "./ai.types.js";
import type { MenuItemDto } from "./menu.types.js";

/** Rough quantity-by-menu-item after applying cart actions (kitchen ETA heuristic). */
export function roughQuantityMapAfterCartActions(
  currentCart: Array<{ itemId: string; quantity: number }>,
  draftCarts: Array<{ id: string; items: Array<{ itemId: string; quantity: number }> }>,
  actions: AiCartAction[],
): Map<string, number> {
  function toMap(lines: Array<{ itemId: string; quantity: number }>): Map<string, number> {
    const m = new Map<string, number>();
    for (const l of lines) {
      m.set(l.itemId, (m.get(l.itemId) ?? 0) + l.quantity);
    }
    return m;
  }

  let map = toMap(currentCart);
  for (const a of actions) {
    switch (a.type) {
      case "CLEAR_CART":
        map = new Map();
        break;
      case "REMOVE_ITEM":
        map.delete(a.itemId);
        break;
      case "UPDATE_QUANTITY":
        if (a.quantity <= 0) map.delete(a.itemId);
        else map.set(a.itemId, a.quantity);
        break;
      case "ADD_ITEM":
        map.set(a.itemId, (map.get(a.itemId) ?? 0) + a.quantity);
        break;
      case "ACTIVATE_DRAFT_CART": {
        const d = draftCarts.find((x) => x.id === a.draftId);
        map = d ? toMap(d.items) : new Map();
        break;
      }
      default:
        break;
    }
  }
  return map;
}

export type OrderEtaBreakdown = {
  kitchenPrepMinutes: number;
  deliveryBufferMinutes: number;
  totalApproxMinutes: number;
  lines: Array<{
    itemId: string;
    name: string;
    quantity: number;
    approxPrepMinutesPerUnit: number;
    linePrepContribution: number;
  }>;
};

const DEFAULT_PREP_MINUTES = 15;
const DEFAULT_PARALLEL_KITCHEN_LANES = 2;
const DEFAULT_DELIVERY_BUFFER_MINUTES = 15;

/** Approximate prep plus delivery buffer from aggregated quantities (parallel kitchen heuristic). */
export function estimateOrderEtaFromQuantities(
  qtyByItemId: Map<string, number>,
  menuItems: MenuItemDto[],
): OrderEtaBreakdown | null {
  if (!qtyByItemId.size) return null;

  const byId = new Map(menuItems.map((m) => [m.id, m]));
  const lines: OrderEtaBreakdown["lines"] = [];
  let rawSum = 0;

  for (const [itemId, quantity] of qtyByItemId) {
    const item = byId.get(itemId);
    const perUnit = item?.approxPrepMinutes ?? DEFAULT_PREP_MINUTES;
    const linePrepContribution = perUnit * quantity;
    rawSum += linePrepContribution;
    lines.push({
      itemId,
      name: item?.name ?? itemId,
      quantity,
      approxPrepMinutesPerUnit: perUnit,
      linePrepContribution,
    });
  }

  const kitchenPrepMinutes = Math.max(
    10,
    Math.ceil(rawSum / DEFAULT_PARALLEL_KITCHEN_LANES),
  );
  const deliveryBufferMinutes = DEFAULT_DELIVERY_BUFFER_MINUTES;
  const totalApproxMinutes = kitchenPrepMinutes + deliveryBufferMinutes;

  return {
    kitchenPrepMinutes,
    deliveryBufferMinutes,
    totalApproxMinutes,
    lines,
  };
}
