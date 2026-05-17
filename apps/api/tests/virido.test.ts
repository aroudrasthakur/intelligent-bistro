import { beforeAll, describe, expect, it } from "vitest";
import type {
  AddItemAction,
  MenuItemDto,
  ModifyItemAction,
  ViridoRequest,
} from "@virido/shared";
import { ViridoResponseSchema } from "@virido/shared";

import { getFullMenuJson } from "../src/services/menu.service.js";
import { viridoFallback } from "../src/services/virido/fallbackReasoner.js";
import { validateViridoResponse } from "../src/services/virido/validate.js";

function emptyReq(message: string, overrides: Partial<ViridoRequest> = {}): ViridoRequest {
  return {
    chatId: "test-chat",
    linkedDraftCartIds: [],
    clientProfile: {},
    userMessage: message,
    currentCart: [],
    draftCarts: [],
    selectedCartItem: null,
    pendingClarification: null,
    conversationHistory: [],
    ...overrides,
  };
}

describe("Virido fallback + validate", () => {
  let menu: MenuItemDto[] = [];

  beforeAll(async () => {
    const m = await getFullMenuJson();
    menu = m.items;
  });

  it("ViridoResponseSchema rejects malformed payloads", () => {
    const bad: unknown = { message: 123, cartActions: "nope" };
    expect(ViridoResponseSchema.safeParse(bad).success).toBe(false);
  });

  it("invalid item ids in cartActions are dropped by validation", () => {
    const raw = {
      message: "Adding a fake item",
      cartActions: [
        { type: "ADD_ITEM", itemId: "totally_fake", quantity: 1, modifiers: [] },
      ],
      selectedItemUpdate: { cartItemId: null, action: "keep" as const },
      pendingClarification: null,
      isOrderComplete: false,
      checkoutReady: false,
      nextQuestion: null,
      confidence: 0.5,
    };
    const { response: out } = validateViridoResponse(raw, emptyReq("hi"), menu);
    expect(out.cartActions.filter((a) => a.type === "ADD_ITEM")).toHaveLength(0);
  });

  it("ACTIVATE_DRAFT_CART with unknown draft id is stripped by validation", () => {
    const raw = {
      message: "Loading draft",
      cartActions: [{ type: "ACTIVATE_DRAFT_CART" as const, draftId: "dc_unknown" }],
      selectedItemUpdate: { cartItemId: null, action: "keep" as const },
      pendingClarification: null,
      isOrderComplete: false,
      checkoutReady: false,
      nextQuestion: null,
      confidence: 0.5,
    };
    const req = emptyReq("hi", {
      draftCarts: [{ id: "dc_real", title: "Lunch", items: [] }],
    });
    const { response: out } = validateViridoResponse(raw, req, menu);
    expect(out.cartActions.some((a) => a.type === "ACTIVATE_DRAFT_CART")).toBe(false);
  });

  it("required modifier missing -> pendingClarification populated and checkoutReady=false", () => {
    const res = viridoFallback(emptyReq("Add fries"), menu);
    const { response: validated } = validateViridoResponse(res, emptyReq("Add fries"), menu);
    const adds = validated.cartActions.filter((a): a is AddItemAction => a.type === "ADD_ITEM");
    expect(adds.length).toBeGreaterThan(0);
    expect(validated.pendingClarification).not.toBeNull();
    expect(validated.pendingClarification?.field?.toLowerCase()).toContain("size");
    expect(validated.checkoutReady).toBe(false);
  });

  it("size answer to a pending clarification produces MODIFY_ITEM with the right value", () => {
    const cartLine = {
      cartItemId: "ci_1",
      itemId: "garlic_parmesan_fries",
      name: "Garlic Parmesan Fries",
      quantity: 1,
      unitPrice: 6.49,
      modifiers: [],
    };
    const req: ViridoRequest = emptyReq("Medium", {
      currentCart: [cartLine],
      pendingClarification: {
        cartItemId: "ci_1",
        field: "Size",
        question: "What size?",
        options: ["Small", "Medium", "Large"],
      },
    });
    const res = viridoFallback(req, menu);
    const modify = res.cartActions.find(
      (a): a is ModifyItemAction => a.type === "MODIFY_ITEM",
    );
    expect(modify).toBeTruthy();
    expect(modify?.itemId).toBe("garlic_parmesan_fries");
    expect(modify?.modifiersToAdd).toContain("medium");
  });

  it("selected cart item + 'no pickles on this one' produces MODIFY_ITEM scoped to that item", () => {
    const cartLine = {
      cartItemId: "ci_2",
      itemId: "spicy_chicken_sandwich",
      name: "Spicy Chicken Sandwich",
      quantity: 1,
      unitPrice: 12.99,
      modifiers: [
        { id: "spicy_lvl_x", name: "Extra Spicy", priceDelta: 0 },
        { id: "scs_size_reg", name: "Regular Size", priceDelta: 0 },
      ],
    };
    const req: ViridoRequest = emptyReq("No pickles on this one", {
      currentCart: [cartLine],
      selectedCartItem: {
        cartItemId: "ci_2",
        itemId: "spicy_chicken_sandwich",
        name: "Spicy Chicken Sandwich",
      },
    });
    const res = viridoFallback(req, menu);
    const modify = res.cartActions.find(
      (a): a is ModifyItemAction => a.type === "MODIFY_ITEM",
    );
    expect(modify).toBeTruthy();
    expect(modify?.itemId).toBe("spicy_chicken_sandwich");
    expect(modify?.modifiersToAdd).toContain("no_pickles");
  });

  it("checkout intent is blocked when a required modifier is missing", () => {
    const cartLine = {
      cartItemId: "ci_3",
      itemId: "garlic_parmesan_fries",
      name: "Garlic Parmesan Fries",
      quantity: 1,
      unitPrice: 6.49,
      modifiers: [],
    };
    const req: ViridoRequest = emptyReq("I'm ready to checkout", {
      currentCart: [cartLine],
    });
    const res = viridoFallback(req, menu);
    const { response: validated } = validateViridoResponse(res, req, menu);
    expect(validated.checkoutReady).toBe(false);
    expect(validated.cartActions.some((a) => a.type === "CHECKOUT_INTENT")).toBe(false);
    expect(validated.pendingClarification).not.toBeNull();
  });

  it("checkout intent passes when every required modifier is satisfied", () => {
    const cartLine = {
      cartItemId: "ci_4",
      itemId: "garlic_parmesan_fries",
      name: "Garlic Parmesan Fries",
      quantity: 1,
      unitPrice: 6.49,
      modifiers: [{ id: "gpf_size_md", name: "Medium", priceDelta: 1 }],
    };
    const req: ViridoRequest = emptyReq("That's all", {
      currentCart: [cartLine],
    });
    const res = viridoFallback(req, menu);
    const { response: validated } = validateViridoResponse(res, req, menu);
    expect(validated.checkoutReady).toBe(true);
    expect(validated.cartActions.some((a) => a.type === "CHECKOUT_INTENT")).toBe(true);
  });
});
