import AsyncStorage from "@react-native-async-storage/async-storage";
import type {
  AiCartAction,
  CartItem,
  CartItemStatus,
  MenuItemDto,
  ModifierOptionDto,
  ViridoDraftCartWire,
  ViridoPendingClarification,
  ViridoSelectedItemUpdate,
} from "@virido/shared";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { randomId } from "../../lib/randomId";

const CART_PERSIST_KEY = "ib.cart.v2";

const TAX_RATE = 0.085;
const RECENT_HIGHLIGHT_MS = 1500;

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

function newDraftId(): string {
  try {
    return `dc_${crypto.randomUUID()}`;
  } catch {
    return `dc_${randomId()}`;
  }
}

/** Fresh ids when copying draft lines into the active cart so selections stay unique. */
function cloneCartLinesWithNewIds(lines: CartItem[]): CartItem[] {
  const now = Date.now();
  return lines.map((l) => ({
    ...l,
    cartItemId: newCartLineId(),
    lastUpdated: now,
  }));
}

export type DraftCart = {
  id: string;
  title: string;
  items: CartItem[];
  updatedAt: number;
};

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
    for (const o of g.options) if (o.id === optionId) return o.value;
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

/**
 * Inspect a cart line against the menu and compute status + missingFields
 * based on which required modifier groups are missing a selection.
 */
function computeLineStatus(
  line: CartItem,
  menu: MenuItemDto[],
): { status: CartItemStatus; missingFields: string[] } {
  const item = menu.find((m) => m.id === line.itemId);
  if (!item) return { status: "complete", missingFields: [] };
  const selected = new Set(line.modifiers.map((m) => m.id));
  const missing: string[] = [];
  for (const g of item.modifierGroups) {
    if (!g.required) continue;
    const has = g.options.some((o) => selected.has(o.id));
    if (!has) missing.push(g.name);
  }
  return {
    status: missing.length ? "needs_clarification" : "complete",
    missingFields: missing,
  };
}

export type CartStore = {
  items: CartItem[];
  drafts: DraftCart[];
  selectedCartItemId: string | null;
  pendingClarification: ViridoPendingClarification | null;
  recentlyUpdated: Record<string, number>;

  createEmptyDraft: (title?: string) => void;
  saveActiveAsDraft: (title?: string) => void;
  activateDraft: (draftId: string, menu: MenuItemDto[]) => void;
  deleteDraft: (draftId: string) => void;
  getDraftWireForVirido: () => ViridoDraftCartWire[];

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

  selectCartItem: (cartItemId: string) => void;
  clearSelection: () => void;
  applySelectedItemUpdate: (update: ViridoSelectedItemUpdate) => void;
  setPendingClarification: (p: ViridoPendingClarification | null) => void;
  markRecentlyUpdated: (cartItemId: string) => void;
  recomputeStatuses: (menu: MenuItemDto[]) => void;

  lineTotal: (line: CartItem) => number;
  getSubtotal: () => number;
  getTax: () => number;
  getTotal: () => number;
  getItemCount: () => number;
  getCheckoutReady: () => boolean;
};

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      drafts: [],
      selectedCartItemId: null,
      pendingClarification: null,
      recentlyUpdated: {},

      createEmptyDraft(title) {
        const n = get().drafts.length + 1;
        const trimmed = title?.trim();
        const draft: DraftCart = {
          id: newDraftId(),
          title: trimmed && trimmed.length ? trimmed.slice(0, 120) : `Draft ${n}`,
          items: [],
          updatedAt: Date.now(),
        };
        set({ drafts: [draft, ...get().drafts] });
      },

      saveActiveAsDraft(title) {
        const active = get().items;
        if (!active.length) return;
        const n = get().drafts.length + 1;
        const trimmed = title?.trim();
        const snapshot = active.map((l) => ({ ...l }));
        const draft: DraftCart = {
          id: newDraftId(),
          title: trimmed && trimmed.length ? trimmed.slice(0, 120) : `Saved order ${n}`,
          items: snapshot,
          updatedAt: Date.now(),
        };
        set({ drafts: [draft, ...get().drafts] });
      },

      activateDraft(draftId, menu) {
        const d = get().drafts.find((x) => x.id === draftId);
        if (!d) return;
        const cloned = cloneCartLinesWithNewIds(d.items.map((l) => ({ ...l })));
        set({
          items: cloned,
          selectedCartItemId: null,
          pendingClarification: null,
          recentlyUpdated: {},
        });
        get().recomputeStatuses(menu);
      },

      deleteDraft(draftId) {
        set({ drafts: get().drafts.filter((d) => d.id !== draftId) });
      },

      getDraftWireForVirido() {
        return get().drafts.map((d) => ({
          id: d.id,
          title: d.title,
          items: d.items.map((line) => ({ ...line })),
        }));
      },

      lineTotal: (line) =>
        line.quantity * (line.unitPrice + line.modifiers.reduce((s, m) => s + m.priceDelta, 0)),

      addItem(menuItem, selected, qty = 1) {
        const modifiers = selected.map((o) => ({ id: o.id, name: o.name, priceDelta: o.priceDelta }));
        const key = modsKey(modifiers);

        const next = [...get().items];
        const idx = next.findIndex((l) => l.itemId === menuItem.id && modsKey(l.modifiers) === key);
        const now = Date.now();
        let touchedId: string;
        if (idx >= 0) {
          const cur = next[idx]!;
          next[idx] = { ...cur, quantity: cur.quantity + qty, lastUpdated: now };
          touchedId = cur.cartItemId;
        } else {
          touchedId = newCartLineId();
          const newLine: CartItem = {
            cartItemId: touchedId,
            itemId: menuItem.id,
            name: menuItem.name,
            quantity: qty,
            unitPrice: menuItem.price,
            modifiers,
            lastUpdated: now,
          };
          const { status, missingFields } = computeLineStatus(newLine, [menuItem]);
          newLine.status = status;
          newLine.missingFields = missingFields;
          next.unshift(newLine);
        }
        set({ items: next });
        get().markRecentlyUpdated(touchedId);
      },

      removeItemByCartId(cartItemId) {
        set({
          items: get().items.filter((i) => i.cartItemId !== cartItemId),
          selectedCartItemId:
            get().selectedCartItemId === cartItemId ? null : get().selectedCartItemId,
        });
      },

      removeLinesByItemId(itemId) {
        const removedIds = new Set(
          get().items.filter((l) => l.itemId === itemId).map((l) => l.cartItemId),
        );
        const selected = get().selectedCartItemId;
        set({
          items: get().items.filter((l) => l.itemId !== itemId),
          selectedCartItemId: selected && removedIds.has(selected) ? null : selected,
        });
      },

      updateQuantityByCartId(cartItemId, quantity) {
        if (quantity <= 0) {
          get().removeItemByCartId(cartItemId);
          return;
        }
        set({
          items: get().items.map((i) =>
            i.cartItemId === cartItemId
              ? { ...i, quantity, lastUpdated: Date.now() }
              : i,
          ),
        });
        get().markRecentlyUpdated(cartItemId);
      },

      updateQuantityByItemId(itemId, quantity) {
        const lines = get().items.filter((i) => i.itemId === itemId);
        if (!lines.length) return;
        if (quantity <= 0) {
          get().removeLinesByItemId(itemId);
          return;
        }
        const now = Date.now();
        set({
          items: get().items.map((i) =>
            i.itemId === itemId ? { ...i, quantity, lastUpdated: now } : i,
          ),
        });
        for (const l of lines) get().markRecentlyUpdated(l.cartItemId);
      },

      modifyItemByItemId(menuItem, valuesToAdd, valuesToRemove) {
        const addSet = new Set(valuesToAdd);
        const rmSet = new Set(valuesToRemove);
        const now = Date.now();
        const touched: string[] = [];

        set({
          items: get().items.map((line) => {
            if (line.itemId !== menuItem.id) return line;
            touched.push(line.cartItemId);

            let mods = [...line.modifiers];
            mods = mods.filter((m) => {
              const v = valueForOption(menuItem, m.id);
              return !(v && rmSet.has(v));
            });

            const merged = [...mods, ...modifiersFromValues(menuItem, [...addSet])];
            return { ...line, modifiers: dedupeMods(merged), lastUpdated: now };
          }),
        });
        for (const id of touched) get().markRecentlyUpdated(id);
      },

      clearCart() {
        set({
          items: [],
          selectedCartItemId: null,
          pendingClarification: null,
          recentlyUpdated: {},
        });
      },

      async resetForDemo() {
        get().clearCart();
        set({ drafts: [] });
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
            case "CREATE_DRAFT_CART":
              get().createEmptyDraft(a.title);
              break;
            case "SAVE_ACTIVE_AS_DRAFT":
              get().saveActiveAsDraft(a.title);
              break;
            case "ACTIVATE_DRAFT_CART":
              get().activateDraft(a.draftId, menu);
              break;
            case "DELETE_DRAFT_CART":
              get().deleteDraft(a.draftId);
              break;
            default:
              break;
          }
        }

        get().recomputeStatuses(menu);
      },

      selectCartItem(cartItemId) {
        const exists = get().items.some((l) => l.cartItemId === cartItemId);
        set({ selectedCartItemId: exists ? cartItemId : null });
      },

      clearSelection() {
        set({ selectedCartItemId: null });
      },

      applySelectedItemUpdate(update) {
        if (update.action === "select" && update.cartItemId) {
          get().selectCartItem(update.cartItemId);
        } else if (update.action === "clear") {
          get().clearSelection();
        }
      },

      setPendingClarification(p) {
        set({ pendingClarification: p });
      },

      markRecentlyUpdated(cartItemId) {
        const now = Date.now();
        set({
          recentlyUpdated: { ...get().recentlyUpdated, [cartItemId]: now },
        });
        setTimeout(() => {
          const cur = get().recentlyUpdated[cartItemId];
          if (cur === now) {
            const next = { ...get().recentlyUpdated };
            delete next[cartItemId];
            set({ recentlyUpdated: next });
          }
        }, RECENT_HIGHLIGHT_MS);
      },

      recomputeStatuses(menu) {
        set({
          items: get().items.map((line) => {
            const { status, missingFields } = computeLineStatus(line, menu);
            return { ...line, status, missingFields };
          }),
        });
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

      getCheckoutReady() {
        const { items } = get();
        if (!items.length) return false;
        return items.every((l) => (l.status ?? "complete") !== "needs_clarification");
      },
    }),
    {
      name: CART_PERSIST_KEY,
      version: 3,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ items: s.items, drafts: s.drafts }),
      migrate: (persisted, fromVersion) => {
        if (!persisted || typeof persisted !== "object")
          return { items: [], drafts: [] as DraftCart[] };
        const state = persisted as { items?: CartItem[]; drafts?: DraftCart[] };
        const items = Array.isArray(state.items) ? state.items : [];
        let drafts = Array.isArray(state.drafts) ? state.drafts : [];
        if (fromVersion < 2) {
          return {
            items: items.map((l) => ({ ...l, status: l.status ?? "complete" })),
            drafts: [],
          };
        }
        if (fromVersion < 3) drafts = [];
        return { items, drafts };
      },
    },
  ),
);
