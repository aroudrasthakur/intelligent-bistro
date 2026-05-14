import { beforeAll, describe, expect, it } from "vitest";
import type { AddItemAction, MenuItemDto } from "@intelligent-bistro/shared";
import { getFullMenuJson } from "../src/services/menu.service.js";
import { fallbackParser } from "../src/services/ai/fallbackParser.js";
import {
  validateActionsAgainstMenu,
} from "../src/services/ai/validateActions.js";

describe("fallbackParser", () => {
  let menu: MenuItemDto[] = [];

  beforeAll(async () => {
    const m = await getFullMenuJson();
    menu = m.items;
  });

  it("adds two spicy chicken sandwiches and large water", async () => {
    const res = fallbackParser(
      {
        message: "Add two spicy chicken sandwiches and a large water",
        cart: [],
      },
      { items: menu },
    );
    expect(res.actions.filter((a) => a.type === "ADD_ITEM")).toHaveLength(2);
    const adds = res.actions.filter((a): a is AddItemAction => a.type === "ADD_ITEM");
    const chicken = adds.find((a) => a.itemId === "spicy_chicken_sandwich");
    const water = adds.find((a) => a.itemId === "still_water" || a.itemId === "sparkling_water");
    expect(chicken).toMatchObject({ quantity: 2, modifiers: expect.arrayContaining(["spicy"]) });
    expect(water).toMatchObject({ quantity: 1, modifiers: expect.arrayContaining(["large"]) });
  });

  it("remove the water", async () => {
    const res = fallbackParser(
      { message: "Remove the water", cart: [] },
      { items: menu },
    );
    expect(res.actions[0]).toMatchObject({ type: "REMOVE_ITEM" });
  });

  it("clears cart", () => {
    const res = fallbackParser(
      { message: "Clear my cart", cart: [] },
      { items: menu },
    );
    expect(res.actions).toEqual([{ type: "CLEAR_CART" }]);
  });

  it("shows cart", () => {
    const res = fallbackParser(
      {
        message: "What's in my cart?",
        cart: [
          {
            cartItemId: "1",
            itemId: "still_water",
            name: "Still Water",
            quantity: 1,
            unitPrice: 2.49,
            modifiers: [],
          },
        ],
      },
      { items: menu },
    );
    expect(res.actions.some((a) => a.type === "SHOW_CART")).toBe(true);
  });

  it("add something vegetarian", () => {
    const res = fallbackParser(
      { message: "Add something vegetarian", cart: [] },
      { items: menu },
    );
    const add = res.actions.find((a): a is AddItemAction => a.type === "ADD_ITEM");
    expect(add).toBeTruthy();
    expect(add?.itemId).toBe("vegan_harvest_bowl");
  });

  it("chicken item clarifies", () => {
    const res = fallbackParser(
      { message: "Add a chicken item", cart: [] },
      { items: menu },
    );
    expect(res.actions.some((a) => a.type === "CLARIFY")).toBe(true);
  });

  it("unicorn burger returns no safe actions after validation strip", async () => {
    const raw = fallbackParser(
      { message: "Add a unicorn burger", cart: [] },
      { items: menu },
    );
    const v = validateActionsAgainstMenu(raw, menu);
    expect(v.actions.filter((a) => a.type === "ADD_ITEM")).toHaveLength(0);
  });

  it("burger with no onions", () => {
    const res = fallbackParser(
      { message: "Add a burger but no onions", cart: [] },
      { items: menu },
    );
    const valid = validateActionsAgainstMenu(res, menu);
    const add = valid.actions.find((a) => a.type === "ADD_ITEM");
    expect(add).toMatchObject({
      type: "ADD_ITEM",
      modifiers: expect.arrayContaining(["no_onions"]),
      itemId: "classic_bistro_burger",
    });
  });
});
