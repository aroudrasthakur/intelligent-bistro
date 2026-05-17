import type { MenuItemDto } from "@virido/shared";
import { beforeEach, describe, expect, it } from "vitest";

import { useCartStore } from "./cart.store";

const FRIES: MenuItemDto = {
  id: "garlic_parmesan_fries",
  name: "Garlic Parmesan Fries",
  description: "Crispy fries.",
  price: 6.49,
  categoryId: "cat_sides",
  imageGradient: "amber",
  isAvailable: true,
  tags: [],
  aliases: ["fries"],
  spiceLevel: 0,
  approxPrepMinutes: 8,
  modifierGroups: [
    {
      id: "gpf_grp_0",
      name: "Size",
      minSelect: 1,
      maxSelect: 1,
      required: true,
      options: [
        { id: "gpf_size_sm", name: "Small", priceDelta: 0, value: "small" },
        { id: "gpf_size_md", name: "Medium", priceDelta: 1, value: "medium" },
        { id: "gpf_size_lg", name: "Large", priceDelta: 2, value: "large" },
      ],
    },
  ],
};

const SANDWICH: MenuItemDto = {
  id: "spicy_chicken_sandwich",
  name: "Spicy Chicken Sandwich",
  description: "Crispy chicken.",
  price: 12.99,
  categoryId: "cat_burgers",
  imageGradient: "tomato",
  isAvailable: true,
  tags: [],
  aliases: [],
  spiceLevel: 3,
  approxPrepMinutes: 15,
  modifierGroups: [
    {
      id: "scs_grp_0",
      name: "Spice Level",
      minSelect: 1,
      maxSelect: 1,
      required: true,
      options: [
        { id: "spicy_lvl_mild", name: "Mild", priceDelta: 0, value: "mild" },
        { id: "spicy_lvl_regular", name: "Spicy", priceDelta: 0, value: "spicy" },
        { id: "spicy_lvl_x", name: "Extra Spicy", priceDelta: 0, value: "extra_spicy" },
      ],
    },
  ],
};

const MENU = [FRIES, SANDWICH];

describe("cart store: applyAiActions and status", () => {
  beforeEach(() => {
    useCartStore.setState({
      items: [],
      drafts: [],
      selectedCartItemId: null,
      pendingClarification: null,
      recentlyUpdated: {},
    });
  });

  it("ADD_ITEM with no required modifier marks line as needs_clarification", () => {
    useCartStore.getState().applyAiActions(
      [{ type: "ADD_ITEM", itemId: "garlic_parmesan_fries", quantity: 1, modifiers: [] }],
      MENU,
    );
    const items = useCartStore.getState().items;
    expect(items).toHaveLength(1);
    expect(items[0]?.status).toBe("needs_clarification");
    expect(items[0]?.missingFields).toEqual(["Size"]);
    expect(useCartStore.getState().getCheckoutReady()).toBe(false);
  });

  it("MODIFY_ITEM that adds the missing required value flips status back to complete", () => {
    useCartStore.getState().applyAiActions(
      [{ type: "ADD_ITEM", itemId: "garlic_parmesan_fries", quantity: 1, modifiers: [] }],
      MENU,
    );
    expect(useCartStore.getState().items[0]?.status).toBe("needs_clarification");

    useCartStore.getState().applyAiActions(
      [
        {
          type: "MODIFY_ITEM",
          itemId: "garlic_parmesan_fries",
          modifiersToAdd: ["medium"],
          modifiersToRemove: [],
        },
      ],
      MENU,
    );
    const items = useCartStore.getState().items;
    expect(items[0]?.status).toBe("complete");
    expect(items[0]?.missingFields).toEqual([]);
    expect(useCartStore.getState().getCheckoutReady()).toBe(true);
  });

  it("ADD_ITEM with all required modifiers chosen is complete and checkoutReady", () => {
    useCartStore.getState().applyAiActions(
      [
        {
          type: "ADD_ITEM",
          itemId: "spicy_chicken_sandwich",
          quantity: 1,
          modifiers: ["spicy"],
        },
      ],
      MENU,
    );
    const items = useCartStore.getState().items;
    expect(items).toHaveLength(1);
    expect(items[0]?.status).toBe("complete");
    expect(useCartStore.getState().getCheckoutReady()).toBe(true);
  });

  it("recomputeStatuses updates legacy lines without status", () => {
    useCartStore.setState({
      items: [
        {
          cartItemId: "legacy_1",
          itemId: "garlic_parmesan_fries",
          name: "Garlic Parmesan Fries",
          quantity: 1,
          unitPrice: 6.49,
          modifiers: [],
        },
      ],
      selectedCartItemId: null,
      pendingClarification: null,
      recentlyUpdated: {},
    });

    useCartStore.getState().recomputeStatuses(MENU);
    const line = useCartStore.getState().items[0];
    expect(line?.status).toBe("needs_clarification");
    expect(line?.missingFields).toEqual(["Size"]);
  });

  it("selectCartItem only succeeds for existing lines and clear works", () => {
    useCartStore.getState().applyAiActions(
      [
        {
          type: "ADD_ITEM",
          itemId: "spicy_chicken_sandwich",
          quantity: 1,
          modifiers: ["spicy"],
        },
      ],
      MENU,
    );
    const id = useCartStore.getState().items[0]!.cartItemId;
    useCartStore.getState().selectCartItem(id);
    expect(useCartStore.getState().selectedCartItemId).toBe(id);

    useCartStore.getState().selectCartItem("does_not_exist");
    expect(useCartStore.getState().selectedCartItemId).toBeNull();
  });

  it("SAVE_ACTIVE_AS_DRAFT snapshots the active cart into drafts", () => {
    useCartStore.getState().applyAiActions(
      [
        {
          type: "ADD_ITEM",
          itemId: "spicy_chicken_sandwich",
          quantity: 1,
          modifiers: ["spicy"],
        },
      ],
      MENU,
    );
    useCartStore.getState().applyAiActions([{ type: "SAVE_ACTIVE_AS_DRAFT" }], MENU);
    const drafts = useCartStore.getState().drafts;
    expect(drafts).toHaveLength(1);
    expect(drafts[0]?.items).toHaveLength(1);
    expect(useCartStore.getState().items).toHaveLength(1);
  });

  it("ACTIVATE_DRAFT_CART replaces active cart with cloned lines", () => {
    useCartStore.setState({
      drafts: [
        {
          id: "dc_test",
          title: "Office lunch",
          updatedAt: 1,
          items: [
            {
              cartItemId: "ci_old",
              itemId: "spicy_chicken_sandwich",
              name: "Spicy Chicken Sandwich",
              quantity: 2,
              unitPrice: 12.99,
              modifiers: [{ id: "spicy_lvl_regular", name: "Spicy", priceDelta: 0 }],
              status: "complete",
              missingFields: [],
            },
          ],
        },
      ],
      items: [],
      selectedCartItemId: null,
      pendingClarification: null,
      recentlyUpdated: {},
    });
    useCartStore.getState().applyAiActions(
      [{ type: "ACTIVATE_DRAFT_CART", draftId: "dc_test" }],
      MENU,
    );
    const active = useCartStore.getState().items;
    expect(active).toHaveLength(1);
    expect(active[0]?.quantity).toBe(2);
    expect(active[0]?.cartItemId).not.toBe("ci_old");
    expect(useCartStore.getState().getCheckoutReady()).toBe(true);
  });

  it("DELETE_DRAFT_CART removes a draft by id", () => {
    useCartStore.setState({
      drafts: [
        {
          id: "dc_a",
          title: "A",
          updatedAt: 1,
          items: [],
        },
      ],
      items: [],
      selectedCartItemId: null,
      pendingClarification: null,
      recentlyUpdated: {},
    });
    useCartStore.getState().applyAiActions([{ type: "DELETE_DRAFT_CART", draftId: "dc_a" }], MENU);
    expect(useCartStore.getState().drafts).toHaveLength(0);
  });

  it("CREATE_DRAFT_CART adds an empty draft", () => {
    useCartStore.getState().applyAiActions([{ type: "CREATE_DRAFT_CART", title: "Later" }], MENU);
    expect(useCartStore.getState().drafts).toHaveLength(1);
    expect(useCartStore.getState().drafts[0]?.title).toBe("Later");
    expect(useCartStore.getState().drafts[0]?.items).toHaveLength(0);
  });
});
