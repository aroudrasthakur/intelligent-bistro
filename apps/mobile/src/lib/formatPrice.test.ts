import { describe, expect, it } from "vitest";

import { formatPrice } from "./formatPrice";

describe("formatPrice", () => {
  it("formats USD amounts", () => {
    expect(formatPrice(12.5)).toBe("$12.50");
    expect(formatPrice(0)).toBe("$0.00");
  });
});
