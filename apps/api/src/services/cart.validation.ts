import type { CartItem, CartValidationResponse } from "@intelligent-bistro/shared";
import { getFullMenuJson } from "./menu.service.js";

export async function validateCartAgainstMenu(cart: CartItem[]): Promise<CartValidationResponse> {
  const { items } = await getFullMenuJson();
  const byId = new Map(items.map((i) => [i.id, i]));
  const errors: string[] = [];
  const normalized: CartItem[] = [];

  for (const line of cart) {
    const item = byId.get(line.itemId);
    if (!item) {
      errors.push(`Unknown itemId ${line.itemId}`);
      continue;
    }
    if (!item.isAvailable) {
      errors.push(`${item.name} unavailable`);
      continue;
    }
    const allowed = new Set(item.modifierGroups.flatMap((g) => g.options.map((o) => o.id)));
    const mods = line.modifiers.filter((m) => allowed.has(m.id));
    normalized.push({ ...line, modifiers: mods });
  }

  return {
    valid: errors.length === 0,
    errors,
    normalizedCart: normalized,
  };
}
