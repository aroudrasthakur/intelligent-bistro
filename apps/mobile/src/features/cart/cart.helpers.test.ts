import { describe, expect, it } from "vitest";

import { modsKey } from "./cart.store";

describe("modsKey", () => {
  it("returns empty string when there are no modifiers", () => {
    expect(modsKey([])).toBe("");
  });

  it("sorts modifier ids for stable dedupe keys", () => {
    expect(
      modsKey([
        { id: "b", name: "B", priceDelta: 1 },
        { id: "a", name: "A", priceDelta: 0 },
      ]),
    ).toBe("a|b");
  });
});
