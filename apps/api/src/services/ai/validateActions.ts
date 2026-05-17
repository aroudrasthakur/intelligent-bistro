import type {
  AiCartAction,
  AiParseResponse,
  MenuItemDto,
} from "@virido/shared";

function sanitizeModifiers(item: MenuItemDto | undefined, mods: string[] | undefined): string[] {
  if (!mods?.length || !item) return [];
  const canon = new Map(
    item.modifierGroups.flatMap((g) =>
      g.options.map((o) => [o.value.toLowerCase(), o.value] as const),
    ),
  );
  const out: string[] = [];
  for (const m of mods) {
    if (typeof m !== "string") continue;
    const c = canon.get(m.toLowerCase());
    if (c) out.push(c);
  }
  return [...new Set(out)];
}

function findItem(items: MenuItemDto[], itemId: string): MenuItemDto | undefined {
  return items.find((i) => i.id === itemId);
}

/** Second-layer validation: sanitize AI/rule output against authoritative menu snapshot */
export function validateActionsAgainstMenu(
  response: AiParseResponse,
  items: MenuItemDto[],
  draftCartIds: ReadonlySet<string> = new Set(),
): AiParseResponse {
  const outActions: AiCartAction[] = [];
  let message = response.message;
  let clarifyQ = response.clarificationQuestion;

  for (const act of response.actions) {
    switch (act.type) {
      case "ADD_ITEM": {
        const item = findItem(items, act.itemId);
        if (!item || !item.isAvailable) break;
        const mods = sanitizeModifiers(item, act.modifiers);
        outActions.push({
          type: "ADD_ITEM",
          itemId: item.id,
          quantity: Math.min(20, Math.max(1, act.quantity)),
          modifiers: mods,
        });
        break;
      }
      case "REMOVE_ITEM": {
        const item = findItem(items, act.itemId);
        if (item) outActions.push({ type: "REMOVE_ITEM", itemId: item.id });
        break;
      }
      case "UPDATE_QUANTITY": {
        const item = findItem(items, act.itemId);
        if (!item || !item.isAvailable) break;
        const q = act.quantity;
        if (q <= 0) outActions.push({ type: "REMOVE_ITEM", itemId: item.id });
        else
          outActions.push({
            type: "UPDATE_QUANTITY",
            itemId: item.id,
            quantity: Math.min(20, Math.max(1, q)),
          });
        break;
      }
      case "MODIFY_ITEM": {
        const item = findItem(items, act.itemId);
        if (!item || !item.isAvailable) break;
        const add = sanitizeModifiers(item, act.modifiersToAdd);
        const rem = sanitizeModifiers(item, act.modifiersToRemove);
        outActions.push({
          type: "MODIFY_ITEM",
          itemId: item.id,
          modifiersToAdd: add,
          modifiersToRemove: rem,
        });
        break;
      }
      case "CLEAR_CART":
      case "SHOW_CART":
      case "CHECKOUT_INTENT":
        outActions.push(act);
        break;
      case "CREATE_DRAFT_CART":
        outActions.push({
          type: "CREATE_DRAFT_CART",
          title: act.title?.trim() ? act.title.trim().slice(0, 120) : undefined,
        });
        break;
      case "SAVE_ACTIVE_AS_DRAFT":
        outActions.push({
          type: "SAVE_ACTIVE_AS_DRAFT",
          title: act.title?.trim() ? act.title.trim().slice(0, 120) : undefined,
        });
        break;
      case "ACTIVATE_DRAFT_CART":
        if (draftCartIds.has(act.draftId))
          outActions.push({ type: "ACTIVATE_DRAFT_CART", draftId: act.draftId });
        break;
      case "DELETE_DRAFT_CART":
        if (draftCartIds.has(act.draftId))
          outActions.push({ type: "DELETE_DRAFT_CART", draftId: act.draftId });
        break;
      case "CLARIFY": {
        const opts = act.options
          .map((o) => {
            const it = findItem(items, o.itemId);
            return it ? { itemId: it.id, name: it.name } : null;
          })
          .filter(Boolean) as Array<{ itemId: string; name: string }>;
        if (opts.length)
          outActions.push({ type: "CLARIFY", reason: act.reason, options: opts });
        break;
      }
      default:
        break;
    }
  }

  const hadDraftOps = response.actions.some((a) =>
    [
      "CREATE_DRAFT_CART",
      "SAVE_ACTIVE_AS_DRAFT",
      "ACTIVATE_DRAFT_CART",
      "DELETE_DRAFT_CART",
    ].includes(a.type),
  );
  const hadIntent = response.actions.some((a) =>
    ["SHOW_CART", "CHECKOUT_INTENT"].includes(a.type),
  );

  if (
    !outActions.length &&
    !response.actions.some((a) => a.type === "CLARIFY") &&
    !hadDraftOps &&
    !hadIntent
  ) {
    message =
      "I couldn't safely update your cart from that — try naming a menu item from the list.";
    clarifyQ = null;
  }

  const clarifyAct = outActions.find((a) => a.type === "CLARIFY") as Extract<
    AiCartAction,
    { type: "CLARIFY" }
  > | undefined;

  return {
    message,
    actions: outActions,
    needsClarification: Boolean(clarifyAct),
    clarificationQuestion:
      clarifyAct && clarifyAct.reason.length ? clarifyAct.reason : clarifyQ ?? null,
  };
}
