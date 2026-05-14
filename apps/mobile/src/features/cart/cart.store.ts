import AsyncStorage from "@react-native-async-storage/async-storage";
import type {
  AiCartAction,
  CartItem,
  MenuItemDto,
  ModifierOptionDto,
} from "@intelligent-bistro/shared";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { randomId } from "../../lib/randomId";

const CART_PERSIST_KEY = "ib.cart.v1";

const TAX_RATE = 0.085;

export function modsKey(modifiers: CartItem["modifiers"]) {
  return [...modifiers.map((m) => m.id)].sort().join("|");
}

function newCartLineId(): string {
  try {
    return `ci_${crypto.randomUUID()}`;
  } catch {
    return `ci_${randomId()}`;
  }
}

function modifiersFromValues(item: MenuItemDto, values: string[]): CartItem["modifiers"] {
  const picked: CartItem["modifiers"] = [];
  const seen = new Set<string>();
  for (const v of values) {
    outer: for (const g of item.modifierGroups) {
      for (const o of g.options) {
        if (o.value === v && !seen.has(o.id)) {
          seen.add(o.id);
          picked.push({ id: o.id, name: o.name, priceDelta: o.priceDelta });
          break outer;
        }
      }
    }
  }
  return picked;
}

function valueForOption(menuItem: MenuItemDto, optionId: string): string | null {
  for (const g of menuItem.modifierGroups)
    for (const o of g.options)
      if (o.id === optionId) return o.value;
  return null;
}

function dedupeMods(mods: CartItem["modifiers"]) {
  const out: CartItem["modifiers"] = [];
  const s = new Set<string>();
  for (const m of mods) {
    if (s.has(m.id)) continue;
    s.add(m.id);
    out.push(m);
  }
  return out;
}

export type CartStore = {
  items: CartItem[];
  addItem: (menuItem: MenuItemDto, selected: ModifierOptionDto[], qty?: number) => void;
  removeItemByCartId: (cartItemId: string) => void;
  removeLinesByItemId: (itemId: string) => void;
  updateQuantityByCartId: (cartItemId: string, quantity: number) => void;
  updateQuantityByItemId: (itemId: string, quantity: number) => void;
  modifyItemByItemId: (
    menuItem: MenuItemDto,
    valuesToAdd: string[],
    valuesToRemove: string[],
  ) => void;
  clearCart: () => void;
  resetForDemo: () => Promise<void>;
  applyAiActions: (actions: AiCartAction[], menu: MenuItemDto[]) => void;

  lineTotal: (line: CartItem) => number;
  getSubtotal: () => number;
  getTax: () => number;
  getTotal: () => number;
  getItemCount: () => number;
};

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],

      lineTotal: (line) =>
        line.quantity * (line.unitPrice + line.modifiers.reduce((s, m) => s + m.priceDelta, 0)),

      addItem(menuItem, selected, qty = 1) {
        const modifiers = selected.map((o) => ({ id: o.id, name: o.name, priceDelta: o.priceDelta }));
        const key = modsKey(modifiers);

        const next = [...get().items];
        const idx = next.findIndex((l) => l.itemId === menuItem.id && modsKey(l.modifiers) === key);
        if (idx >= 0) {
          const cur = next[idx]!;
          next[idx] = { ...cur, quantity: cur.quantity + qty };
        } else {
          next.unshift({
            cartItemId: newCartLineId(),
            itemId: menuItem.id,
            name: menuItem.name,
            quantity: qty,
            unitPrice: menuItem.price,
            modifiers,
          });
        }
        set({ items: next });
      },

      removeItemByCartId(cartItemId) {
        set({ items: get().items.filter((i) => i.cartItemId !== cartItemId) });
      },

      removeLinesByItemId(itemId) {
        set({ items: get().items.filter((l) => l.itemId !== itemId) });
      },

      updateQuantityByCartId(cartItemId, quantity) {
        if (quantity <= 0) get().removeItemByCartId(cartItemId);
        else
          set({
            items: get().items.map((i) =>
              i.cartItemId === cartItemId ? { ...i, quantity } : i,
            ),
          });
      },

      updateQuantityByItemId(itemId, quantity) {
        const lines = get().items.filter((i) => i.itemId === itemId);
        if (!lines.length) return;
        if (quantity <= 0) get().removeLinesByItemId(itemId);
        else set({ items: get().items.map((i) => (i.itemId === itemId ? { ...i, quantity } : i)) });
      },

      modifyItemByItemId(menuItem, valuesToAdd, valuesToRemove) {
        const addSet = new Set(valuesToAdd);
        const rmSet = new Set(valuesToRemove);

        set({
          items: get().items.map((line) => {
            if (line.itemId !== menuItem.id) return line;

            let mods = [...line.modifiers];
            mods = mods.filter((m) => {
              const v = valueForOption(menuItem, m.id);
              return !(v && rmSet.has(v));
            });

            const merged = [...mods, ...modifiersFromValues(menuItem, [...addSet])];
            return { ...line, modifiers: dedupeMods(merged) };
          }),
        });
      },

      clearCart() {
        set({ items: [] });
      },

      async resetForDemo() {
        get().clearCart();
        await AsyncStorage.removeItem(CART_PERSIST_KEY);
      },

      applyAiActions(actions: AiCartAction[], menu: MenuItemDto[]) {
        const find = (id: string) => menu.find((m) => m.id === id);

        for (const a of actions) {
          switch (a.type) {
            case "CLEAR_CART":
              get().clearCart();
              break;
            case "REMOVE_ITEM":
              get().removeLinesByItemId(a.itemId);
              break;
            case "UPDATE_QUANTITY":
              get().updateQuantityByItemId(a.itemId, a.quantity);
              break;
            case "ADD_ITEM": {
              const item = find(a.itemId);
              if (!item || !item.isAvailable) break;
              const mods = modifiersFromValues(item, a.modifiers);
              /* Map value strings into ModifierOptionDto by id */
              const selected: ModifierOptionDto[] = [];
              for (const m of mods) {
                outer: for (const g of item.modifierGroups) {
                  for (const o of g.options)
                    if (o.id === m.id) {
                      selected.push(o);
                      break outer;
                    }
                }
              }
              get().addItem(item, selected, a.quantity);
              break;
            }
            case "MODIFY_ITEM": {
              const mi = find(a.itemId);
              if (!mi) break;
              get().modifyItemByItemId(mi, a.modifiersToAdd, a.modifiersToRemove);
              break;
            }
            default:
              break;
          }
        }
      },

      getSubtotal() {
        return get().items.reduce((sum, line) => sum + get().lineTotal(line), 0);
      },

      getTax() {
        return get().getSubtotal() * TAX_RATE;
      },

      getTotal() {
        return get().getSubtotal() + get().getTax();
      },

      getItemCount() {
        return get().items.reduce((n, line) => n + line.quantity, 0);
      },
    }),
    {
      name: CART_PERSIST_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ items: s.items }),
    },
  ),
);
