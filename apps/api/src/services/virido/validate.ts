import type {
  AiCartAction,
  AiParseResponse,
  MenuItemDto,
  ViridoProfileUpdate,
  ViridoRequest,
  ViridoResponse,
} from "@virido/shared";
import {
  AiParseResponseSchema,
  estimateOrderEtaFromQuantities,
  roughQuantityMapAfterCartActions,
  ViridoLlmResponseSchema,
} from "@virido/shared";

import { validateActionsAgainstMenu } from "../ai/validateActions.js";

export type ValidatedViridoPack = {
  response: ViridoResponse;
  profilePatch: ViridoProfileUpdate | null;
};

function sanitizeProfilePatch(raw: ViridoProfileUpdate | null | undefined): ViridoProfileUpdate | null {
  if (!raw) return null;
  const out: ViridoProfileUpdate = {};
  if (raw.deliveryAddress !== undefined) {
    const t = raw.deliveryAddress?.trim();
    out.deliveryAddress = t?.length ? t.slice(0, 600) : null;
  }
  if (raw.deliveryInstructions !== undefined) {
    const t = raw.deliveryInstructions?.trim();
    out.deliveryInstructions = t?.length ? t.slice(0, 600) : null;
  }
  return Object.keys(out).length ? out : null;
}

/**
 * Project current cart + cartActions into modifier-value buckets per line so we
 * can detect required-modifier coverage independently of the reasoner output.
 */
function projectCart(
  current: ViridoRequest["currentCart"],
  actions: AiCartAction[],
  items: MenuItemDto[],
): Array<{ itemId: string; modValues: Set<string> }> {
  const lines = current.map((c) => ({
    itemId: c.itemId,
    modValues: new Set(c.modifiers.map((m) => valueFromOptionId(items, c.itemId, m.id))),
  }));

  for (const a of actions) {
    if (a.type === "ADD_ITEM") {
      for (let i = 0; i < a.quantity; i++) {
        lines.push({ itemId: a.itemId, modValues: new Set(a.modifiers) });
      }
    } else if (a.type === "REMOVE_ITEM") {
      const idx = lines.findIndex((l) => l.itemId === a.itemId);
      if (idx >= 0) lines.splice(idx, 1);
    } else if (a.type === "MODIFY_ITEM") {
      const line = lines.find((l) => l.itemId === a.itemId);
      if (line) {
        for (const v of a.modifiersToAdd) line.modValues.add(v);
        for (const v of a.modifiersToRemove) line.modValues.delete(v);
      }
    } else if (a.type === "CLEAR_CART") {
      lines.length = 0;
    }
  }
  return lines;
}

function valueFromOptionId(items: MenuItemDto[], itemId: string, optId: string): string {
  const item = items.find((i) => i.id === itemId);
  if (!item) return optId;
  for (const g of item.modifierGroups)
    for (const o of g.options) if (o.id === optId) return o.value;
  return optId;
}

function allRequiredModifiersSatisfied(
  current: ViridoRequest["currentCart"],
  actions: AiCartAction[],
  items: MenuItemDto[],
): boolean {
  const projected = projectCart(current, actions, items);
  if (projected.length === 0) return false;
  for (const line of projected) {
    const item = items.find((i) => i.id === line.itemId);
    if (!item) continue;
    for (const g of item.modifierGroups) {
      if (!g.required) continue;
      const groupValues = new Set(g.options.map((o) => o.value));
      const has = [...line.modValues].some((v) => groupValues.has(v));
      if (!has) return false;
    }
  }
  return true;
}

function sanitizeCartActions(
  cartActions: AiCartAction[],
  items: MenuItemDto[],
  draftCartIds: ReadonlySet<string>,
): AiCartAction[] {
  const wrapped: AiParseResponse = AiParseResponseSchema.parse({
    message: "",
    actions: cartActions,
    needsClarification: false,
    clarificationQuestion: null,
  });
  const out = validateActionsAgainstMenu(wrapped, items, draftCartIds);
  return out.actions;
}

function baselineCartAfterStructuralOps(
  req: ViridoRequest,
  actions: AiCartAction[],
): ViridoRequest["currentCart"] {
  let cart = [...req.currentCart];
  for (const a of actions) {
    if (a.type === "CLEAR_CART") cart = [];
    else if (a.type === "ACTIVATE_DRAFT_CART") {
      const d = req.draftCarts.find((x) => x.id === a.draftId);
      if (d) cart = d.items.map((x) => ({ ...x }));
    }
  }
  return cart;
}

function menuMutatingActions(actions: AiCartAction[]): AiCartAction[] {
  return actions.filter((a) =>
    ["ADD_ITEM", "REMOVE_ITEM", "MODIFY_ITEM", "UPDATE_QUANTITY"].includes(a.type),
  );
}

/**
 * Validate LLM/rule JSON and emit the hardened wire response plus optional profile patch.
 */
export function validateViridoResponse(
  raw: unknown,
  req: ViridoRequest,
  items: MenuItemDto[],
): ValidatedViridoPack {
  const parsed = ViridoLlmResponseSchema.parse(raw);

  const draftCartIds = new Set(req.draftCarts.map((d) => d.id));
  const cleanActions = sanitizeCartActions(parsed.cartActions, items, draftCartIds);
  const wantsCheckout = cleanActions.some((a) => a.type === "CHECKOUT_INTENT");

  const baselineCart = baselineCartAfterStructuralOps(req, cleanActions);
  const menuActs = menuMutatingActions(cleanActions);
  const allSatisfied = allRequiredModifiersSatisfied(baselineCart, menuActs, items);

  const finalActions = wantsCheckout && !allSatisfied
    ? cleanActions.filter((a) => a.type !== "CHECKOUT_INTENT")
    : cleanActions;

  const checkoutReady = allSatisfied && !parsed.pendingClarification;
  const isOrderComplete = parsed.isOrderComplete && checkoutReady;

  const cartIds = new Set(req.currentCart.map((c) => c.cartItemId));
  let pending = parsed.pendingClarification;
  if (pending && pending.cartItemId && !cartIds.has(pending.cartItemId)) {
    pending = { ...pending, cartItemId: null };
  }

  let sel = parsed.selectedItemUpdate;
  if (sel.action === "select" && sel.cartItemId && !cartIds.has(sel.cartItemId)) {
    sel = { cartItemId: null, action: "keep" };
  }

  const qtyMap = roughQuantityMapAfterCartActions(
    req.currentCart.map((l) => ({ itemId: l.itemId, quantity: l.quantity })),
    req.draftCarts.map((d) => ({
      id: d.id,
      items: d.items.map((li) => ({ itemId: li.itemId, quantity: li.quantity })),
    })),
    finalActions,
  );
  const eta = estimateOrderEtaFromQuantities(qtyMap, items);

  const { profileUpdate, ...restModel } = parsed;

  const response: ViridoResponse = {
    ...restModel,
    cartActions: finalActions,
    selectedItemUpdate: sel,
    pendingClarification: pending,
    checkoutReady,
    isOrderComplete,
    nextQuestion: pending?.question ?? parsed.nextQuestion ?? null,
    estimatedOrderPrepMinutes: eta?.totalApproxMinutes ?? null,
    kitchenPrepMinutes: eta?.kitchenPrepMinutes ?? null,
    deliveryBufferMinutes: eta?.deliveryBufferMinutes ?? null,
    profileApplied: false,
    needsDeliveryProfile: false,
  };

  return {
    response,
    profilePatch: sanitizeProfilePatch(profileUpdate ?? null),
  };
}
