import type {
  AiCartAction,
  MenuItemDto,
  ViridoPendingClarification,
  ViridoRequest,
  ViridoLlmResponse,
} from "@virido/shared";
import {
  estimateOrderEtaFromQuantities,
  roughQuantityMapAfterCartActions,
} from "@virido/shared";
import { fallbackParser } from "../ai/fallbackParser.js";
import { normalizeText } from "../../utils/normalizeText.js";

/**
 * Walks each cart line (after `actions` are applied conceptually) and reports
 * the first required modifier group on the first incomplete line.
 *
 * We do this against a *projected* cart computed from currentCart + actions, but
 * to keep the fallback simple we project only ADD_ITEM/MODIFY_ITEM/REMOVE_ITEM.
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

function findFirstMissing(
  projected: ReturnType<typeof projectCart>,
  items: MenuItemDto[],
):
  | {
      itemId: string;
      groupName: string;
      options: string[];
    }
  | null {
  for (const line of projected) {
    const item = items.find((i) => i.id === line.itemId);
    if (!item) continue;
    for (const g of item.modifierGroups) {
      if (!g.required) continue;
      const groupValues = new Set(g.options.map((o) => o.value));
      const has = [...line.modValues].some((v) => groupValues.has(v));
      if (!has) {
        return {
          itemId: line.itemId,
          groupName: g.name,
          options: g.options.map((o) => o.name),
        };
      }
    }
  }
  return null;
}

function questionFor(group: string, options: string[]): string {
  if (/size/i.test(group)) return `What size would you like? (${options.join(", ")})`;
  if (/spice/i.test(group)) return `How spicy? (${options.join(", ")})`;
  if (/bread/i.test(group)) return `Which bread? (${options.join(", ")})`;
  if (/base/i.test(group)) return `Which base? (${options.join(", ")})`;
  return `Which ${group.toLowerCase()}? (${options.join(", ")})`;
}

const SIZE_TOKENS: Record<string, string> = {
  small: "small",
  sm: "small",
  medium: "medium",
  med: "medium",
  large: "large",
  lg: "large",
  regular: "regular",
};

function detectSimpleAnswer(
  msg: string,
  options: string[],
): string | null {
  const norm = normalizeText(msg);
  const tokens = norm.split(/\s+/);
  // Match against option names (lowercased, e.g. "Mild" -> "mild")
  for (const opt of options) {
    const o = opt.toLowerCase();
    if (norm === o) return opt;
    if (tokens.includes(o)) return opt;
  }
  // Heuristic mapping for common size words
  for (const t of tokens) {
    const mapped = SIZE_TOKENS[t];
    if (!mapped) continue;
    const hit = options.find((o) => o.toLowerCase().includes(mapped));
    if (hit) return hit;
  }
  return null;
}

function optionValueByName(
  item: MenuItemDto,
  groupName: string,
  optionName: string,
): string | null {
  const group = item.modifierGroups.find((g) =>
    g.name.toLowerCase() === groupName.toLowerCase(),
  );
  if (!group) return null;
  const opt = group.options.find(
    (o) => o.name.toLowerCase() === optionName.toLowerCase(),
  );
  return opt ? opt.value : null;
}

function isSelectedReference(msg: string): boolean {
  const n = normalizeText(msg);
  return /\b(this|this one|that one|make it|on this|the (first|second|third|fourth|last))\b/.test(n);
}

function llm(
  message: string,
  partial: Partial<Omit<ViridoLlmResponse, "message">> = {},
): ViridoLlmResponse {
  return {
    message,
    cartActions: [],
    selectedItemUpdate: { cartItemId: null, action: "keep" },
    pendingClarification: null,
    isOrderComplete: false,
    checkoutReady: false,
    nextQuestion: null,
    confidence: 0.65,
    intentCategory: "general_conversation",
    estimatedOrderPrepMinutes: null,
    profileUpdate: null,
    ...partial,
  };
}

function safeFallback(
  message = "Sorry, I had trouble updating that. Could you say it one more time?",
): ViridoLlmResponse {
  return llm(message, { confidence: 0.2, intentCategory: "general_conversation" });
}

/**
 * Deterministic fallback. Reuses the rule-based `fallbackParser` for the heavy
 * lifting on add/remove/modify intent, then layers Virido-specific behavior:
 * pending-clarification answers, selected-item context, and required-modifier
 * detection that drives `pendingClarification` / `checkoutReady`.
 */
export function viridoFallback(req: ViridoRequest, items: MenuItemDto[]): ViridoLlmResponse {
  const message = req.userMessage.trim();
  const norm = normalizeText(message);

  if (!message) return safeFallback();

  // Timing — ETA from menu prep metadata (server validation recomputes for the wire payload too).
  if (
    /\bhow long\b/.test(norm) ||
    (/\bestimate\b/i.test(norm) && /\b(minute|time|delivery|order)\b/.test(norm))
  ) {
    const qtyMap = roughQuantityMapAfterCartActions(
      req.currentCart.map((l) => ({ itemId: l.itemId, quantity: l.quantity })),
      req.draftCarts.map((d) => ({
        id: d.id,
        items: d.items.map((li) => ({ itemId: li.itemId, quantity: li.quantity })),
      })),
      [],
    );
    const eta = estimateOrderEtaFromQuantities(qtyMap, items);
    const mins = eta?.totalApproxMinutes;
    return llm(
      mins
        ? `Rough ETA for what's in your cart right now: about ${mins} minutes total (kitchen throughput estimate plus a delivery buffer). This refreshes whenever your cart changes.`
        : `Add something to your cart and I can estimate prep plus delivery buffer.`,
      {
        intentCategory: "order_timing",
        confidence: mins ? 0.55 : 0.42,
      },
    );
  }

  if (
    /\b(deliver(y)? to|delivery address|shipping address|drop[- ]?off|hand[- ]?off)\b/.test(norm)
  ) {
    return llm(
      `Tell me your full street address and any gate codes or lobby instructions — I’ll repeat them back so we can save them on your profile before checkout.`,
      { intentCategory: "delivery_profile", confidence: 0.41 },
    );
  }

  // Menu education — match modifier names / descriptions without hard-coded dish lists.
  if (
    /\bwhat\s+(is|are)\b/.test(norm) ||
    /\bwhat'?s\b/.test(norm) ||
    /\bexplain\b/.test(norm) ||
    /\btell me about\b/.test(norm)
  ) {
    const tokens = norm.split(/\s+/).filter((t) => t.length > 3);
    for (const item of items) {
      const itemNorm = normalizeText(item.name);
      if (tokens.some((t) => itemNorm.includes(t))) {
        return llm(`${item.name}: ${item.description}`, {
          intentCategory: "menu_information",
          confidence: 0.44,
        });
      }
      for (const g of item.modifierGroups) {
        for (const opt of g.options) {
          const optNorm = normalizeText(opt.name);
          if (!optNorm.length) continue;
          const hit =
            tokens.some((t) => optNorm.includes(t) || t.includes(optNorm.split(/\s+/)[0] ?? "")) ||
            norm.includes(optNorm);
          if (hit) {
            return llm(
              `${opt.name} (${g.name} on ${item.name}) is one of our listed choices — dish description: ${item.description}`,
              { intentCategory: "menu_information", confidence: 0.48 },
            );
          }
        }
      }
    }
  }

  // 1) Pending clarification — try to consume the user's reply as the answer.
  if (req.pendingClarification && req.pendingClarification.cartItemId) {
    const targetCartItemId = req.pendingClarification.cartItemId;
    const targetLine = req.currentCart.find((c) => c.cartItemId === targetCartItemId);
    if (targetLine) {
      const item = items.find((i) => i.id === targetLine.itemId);
      const opts = req.pendingClarification.options;
      const matched = detectSimpleAnswer(message, opts);
      if (item && matched) {
        const value = optionValueByName(
          item,
          req.pendingClarification.field ?? "",
          matched,
        );
        if (value) {
          const action: AiCartAction = {
            type: "MODIFY_ITEM",
            itemId: targetLine.itemId,
            modifiersToAdd: [value],
            modifiersToRemove: [],
          };
          const projected = projectCart(req.currentCart, [action], items);
          const next = findFirstMissing(projected, items);
          const checkoutReady = !next;
          return llm(`Got it — ${matched.toLowerCase()} on ${targetLine.name}.`, {
            cartActions: [action],
            selectedItemUpdate: { cartItemId: targetCartItemId, action: "keep" },
            pendingClarification: next
              ? {
                  cartItemId:
                    req.currentCart.find((c) => c.itemId === next.itemId)?.cartItemId ?? null,
                  field: next.groupName,
                  question: questionFor(next.groupName, next.options),
                  options: next.options,
                }
              : null,
            isOrderComplete: false,
            checkoutReady,
            nextQuestion: next ? questionFor(next.groupName, next.options) : null,
            confidence: 0.85,
            intentCategory: "cart_operations",
          });
        }
      }
    }
  }

  // 2) Draft carts — phrases mapped to structured actions (ids validated downstream).
  const drafts = req.draftCarts ?? [];

  if (
    /\b(save|store)\b/.test(norm) &&
    /\bdraft\b/.test(norm) &&
    req.currentCart.length > 0
  ) {
    return llm("Saved your current order as a draft.", {
      cartActions: [{ type: "SAVE_ACTIVE_AS_DRAFT" }],
      confidence: 0.78,
      intentCategory: "cart_operations",
    });
  }

  if (
    /\b(new|create|start)\s+(an?\s+)?(empty\s+)?draft\b/.test(norm) ||
    /\bdraft\s+cart\b/.test(norm)
  ) {
    return llm("Created a new draft cart.", {
      cartActions: [{ type: "CREATE_DRAFT_CART" }],
      confidence: 0.76,
      intentCategory: "cart_operations",
    });
  }

  if (
    drafts.length &&
    /\b(use|load|open|switch|apply)\b/.test(norm) &&
    /\bdraft\b/.test(norm)
  ) {
    let draft = drafts[0]!;
    for (const d of drafts) {
      const t = normalizeText(d.title);
      if (t.length >= 3 && norm.includes(t)) {
        draft = d;
        break;
      }
    }
    return llm(`Loaded "${draft.title}" into your active cart.`, {
      cartActions: [{ type: "ACTIVATE_DRAFT_CART", draftId: draft.id }],
      selectedItemUpdate: { cartItemId: null, action: "clear" },
      confidence: 0.74,
      intentCategory: "cart_operations",
    });
  }

  if (
    drafts.length &&
    /\b(delete|remove|discard)\b/.test(norm) &&
    /\bdraft\b/.test(norm)
  ) {
    let draft = drafts[0]!;
    for (const d of drafts) {
      const t = normalizeText(d.title);
      if (t.length >= 3 && norm.includes(t)) {
        draft = d;
        break;
      }
    }
    return llm(`Removed draft "${draft.title}".`, {
      cartActions: [{ type: "DELETE_DRAFT_CART", draftId: draft.id }],
      confidence: 0.73,
      intentCategory: "cart_operations",
    });
  }

  // 3) Selected item: "no pickles on this one" / "make it large" -> MODIFY_ITEM
  if (req.selectedCartItem && isSelectedReference(message)) {
    const sel = req.selectedCartItem;
    const item = items.find((i) => i.id === sel.itemId);
    if (item) {
      const allValues = new Set(
        item.modifierGroups.flatMap((g) => g.options.map((o) => o.value)),
      );
      const toAdd: string[] = [];
      const toRemove: string[] = [];

      // "no X" — remove X if X is a known value
      const noMatches = norm.match(/\bno\s+([a-z]+)\b/g) ?? [];
      for (const m of noMatches) {
        const word = m.replace(/\bno\s+/, "").replace(/s$/, "");
        const value = `no_${word}`;
        const valueAlt = `no_${word}s`;
        if (allValues.has(value)) toAdd.push(value);
        else if (allValues.has(valueAlt)) toAdd.push(valueAlt);
      }

      // Other modifier hooks
      const HOOKS: Array<{ re: RegExp; value: string }> = [
        { re: /\bextra spicy\b/, value: "extra_spicy" },
        { re: /\bmild\b/, value: "mild" },
        { re: /\bspicy\b/, value: "spicy" },
        { re: /\blarge\b/, value: "large" },
        { re: /\bmedium\b/, value: "medium" },
        { re: /\bsmall\b/, value: "small" },
        { re: /\bregular\b/, value: "regular" },
        { re: /\bextra cheese\b/, value: "extra_cheese" },
        { re: /\bavocado\b/, value: "add_avocado" },
        { re: /\bextra sauce\b/, value: "extra_sauce" },
        { re: /\bcombo\b/, value: "combo" },
      ];
      for (const h of HOOKS) {
        if (allValues.has(h.value) && h.re.test(norm)) toAdd.push(h.value);
      }

      if (toAdd.length || toRemove.length) {
        const action: AiCartAction = {
          type: "MODIFY_ITEM",
          itemId: item.id,
          modifiersToAdd: [...new Set(toAdd)],
          modifiersToRemove: [...new Set(toRemove)],
        };
        const projected = projectCart(req.currentCart, [action], items);
        const next = findFirstMissing(projected, items);
        return llm(`Done — updated ${sel.name}.`, {
          cartActions: [action],
          selectedItemUpdate: { cartItemId: sel.cartItemId, action: "keep" },
          pendingClarification: next
            ? {
                cartItemId:
                  req.currentCart.find((c) => c.itemId === next.itemId)?.cartItemId ?? null,
                field: next.groupName,
                question: questionFor(next.groupName, next.options),
                options: next.options,
              }
            : null,
          isOrderComplete: false,
          checkoutReady: !next,
          nextQuestion: next ? questionFor(next.groupName, next.options) : null,
          confidence: 0.7,
          intentCategory: "cart_operations",
        });
      }
    }
  }

  // 4) Delegate add/remove/clear/show/checkout intents to the existing rule parser.
  const parsed = fallbackParser(
    { message, cart: req.currentCart },
    { items },
  );

  const cartActions: AiCartAction[] = parsed.actions.filter(
    (a) => a.type !== "CLARIFY" && a.type !== "SHOW_CART",
  );

  const wantsCheckout = parsed.actions.some((a) => a.type === "CHECKOUT_INTENT") ||
    /\b(thats all|that s all|that is all|im done|i am done|im ready|i am ready|ready to checkout|ready for checkout)\b/.test(
      norm,
    );

  const projected = projectCart(req.currentCart, cartActions, items);
  const next = findFirstMissing(projected, items);

  // Build pending clarification from first missing required group, if any.
  const pending: ViridoPendingClarification | null = next
    ? {
        // Prefer a freshly added line for the same item if present in actions.
        cartItemId:
          req.currentCart.find((c) => c.itemId === next.itemId)?.cartItemId ?? null,
        field: next.groupName,
        question: questionFor(next.groupName, next.options),
        options: next.options,
      }
    : null;

  let outMessage = parsed.message;
  if (pending && cartActions.some((a) => a.type === "ADD_ITEM" && a.itemId === next!.itemId)) {
    outMessage = `${parsed.message} ${pending.question}`.trim();
  }

  if (wantsCheckout) {
    if (!next && req.currentCart.length > 0) {
      return llm("Perfect — your order is ready for checkout.", {
        cartActions: [{ type: "CHECKOUT_INTENT" }],
        selectedItemUpdate: { cartItemId: null, action: "clear" },
        isOrderComplete: true,
        checkoutReady: true,
        confidence: 0.9,
        intentCategory: "cart_operations",
      });
    }
    return llm(
      pending ? `Almost — ${pending.question}` : "Your cart is empty. Add something first?",
      {
        pendingClarification: pending,
        checkoutReady: false,
        nextQuestion: pending?.question ?? null,
        confidence: 0.6,
        intentCategory: "cart_operations",
      },
    );
  }

  if (!cartActions.length && !pending) {
    return safeFallback(parsed.message);
  }

  return llm(outMessage || "Done.", {
    cartActions,
    pendingClarification: pending,
    checkoutReady:
      !pending && req.currentCart.length + cartActions.filter((a) => a.type === "ADD_ITEM").length > 0,
    nextQuestion: pending?.question ?? null,
    confidence: 0.65,
    intentCategory: cartActions.length ? "cart_operations" : "general_conversation",
  });
}

export const VIRIDO_SAFE_FALLBACK_MESSAGE =
  "Sorry, I had trouble updating that. Could you say it one more time?";
