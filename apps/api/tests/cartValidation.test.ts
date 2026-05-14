import { describe, expect, it } from "vitest";

import type { AddItemAction, AiParseResponse, MenuItemDto } from "@intelligent-bistro/shared";
import { validateActionsAgainstMenu } from "../src/services/ai/validateActions.js";
import { getFullMenuJson } from "../src/services/menu.service.js";

describe("validateActionsAgainstMenu", () => {
  it("strips unavailable item add", async () => {
    const menu = (await getFullMenuJson()).items.map((i) =>
      i.id === "classic_bistro_burger" ? { ...i, isAvailable: false } : i,
    ) as MenuItemDto[];

    const res: AiParseResponse = {
      message: "",
      actions: [{ type: "ADD_ITEM", itemId: "classic_bistro_burger", quantity: 1, modifiers: [] }],
      needsClarification: false,
      clarificationQuestion: null,
    };
    const v = validateActionsAgainstMenu(res, menu);
    expect(v.actions.every((a) => a.type !== "ADD_ITEM")).toBe(true);
  });

  it("coerces invalid modifiers", async () => {
    const menu = (await getFullMenuJson()).items;
    const res: AiParseResponse = {
      message: "",
      actions: [
        {
          type: "ADD_ITEM",
          itemId: "spicy_chicken_sandwich",
          quantity: 1,
          modifiers: ["bogus_modifier"],
        },
      ],
      needsClarification: false,
      clarificationQuestion: null,
    };
    const validated = validateActionsAgainstMenu(res, menu);
    const add = validated.actions.find((a): a is AddItemAction => a.type === "ADD_ITEM");
    expect(add).toBeDefined();
    expect(add!.modifiers).toEqual([]);
  });

  it("updates quantity zero to REMOVE_ITEM", async () => {
    const menu = await getFullMenuJson();
    const res: AiParseResponse = {
      message: "",
      actions: [{ type: "UPDATE_QUANTITY", itemId: "still_water", quantity: 0 }],
      needsClarification: false,
      clarificationQuestion: null,
    };
    const v = validateActionsAgainstMenu(res, menu.items);
    expect(v.actions[0]).toMatchObject({ type: "REMOVE_ITEM", itemId: "still_water" });
  });
});
