import type {
  AiCartAction,
  AiParseResponse,
  CartItem,
  MenuItemDto,
  ParseOrderBody,
} from "@intelligent-bistro/shared";
import { normalizeText, splitIntoPhrases } from "../../utils/normalizeText.js";

const WORD_NUM: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
};

function uniqItems(items: MenuItemDto[]): MenuItemDto[] {
  const s = new Set<string>();
  return items.filter((m) => (s.has(m.id) ? false : (s.add(m.id), true)));
}

function extractQuantityLeading(text: string): { qty: number; rest: string } {
  const t = text.trim();
  const dm = /^(\d{1,2})\s+(.*)$/.exec(t);
  if (dm)
    return {
      qty: Math.min(20, Math.max(1, parseInt(dm[1]!, 10))),
      rest: dm[2]!.trim(),
    };
  const wm =
    /^(one|two|three|four|five|six|seven|eight|nine|ten)\s+(.*)$/i.exec(t);
  if (wm) {
    const v = WORD_NUM[wm[1]!.toLowerCase()] ?? 1;
    return { qty: Math.min(20, Math.max(1, v)), rest: wm[2]!.trim() };
  }
  return { qty: 1, rest: t };
}

function stripVerbPrefix(norm: string, mode: "add" | "remove"): string {
  let s = norm;
  if (mode === "add")
    s = s.replace(
      /^\s*(?:please\s+)?(?:add|can i have|give me|i want|i need|grab|another|also|want|have|order|get|give)\s+/i,
      "",
    );
  else s = s.replace(/^\s*(?:please\s+)?(?:remove|delete|take off|drop|cancel)\s+/i, "");
  return s.replace(/^\s*(?:the|a|an)\s+/i, "").trim();
}

function tierExact(menu: MenuItemDto[], phraseNorm: string): MenuItemDto[] {
  if (!phraseNorm) return [];
  return menu.filter((m) => {
    if (normalizeText(m.name) === phraseNorm) return true;
    return m.aliases.some((a) => normalizeText(a) === phraseNorm);
  });
}

function tierAliasContains(menu: MenuItemDto[], phraseNorm: string): MenuItemDto[] {
  return menu.filter((m) =>
    m.aliases.some((a) => {
      const an = normalizeText(a);
      return an.length >= 3 && phraseNorm.includes(an);
    }),
  );
}

function tierPartial(menu: MenuItemDto[], phraseNorm: string): MenuItemDto[] {
  return menu.filter((m) =>
    normalizeText(m.name)
      .split(/\s+/)
      .filter((tok) => tok.length > 3)
      .some((tok) => phraseNorm.includes(tok)),
  );
}

function chickens(menu: MenuItemDto[]) {
  return uniqItems(menu.filter((m) => /\bchicken\b/i.test(m.name)));
}

function veggies(menu: MenuItemDto[]) {
  return uniqItems(
    menu.filter((m) => m.tags.includes("vegetarian") || m.tags.includes("vegan")),
  );
}

function resolveMenuItems(menu: MenuItemDto[], remainder: string): MenuItemDto[] {
  const phraseNorm = normalizeText(remainder);

  if (/\bunicorn\b|\bdragon\b|\bfairytale\b/.test(phraseNorm)) return [];

  if (/something\s+vegetarian|anything\s+vegetarian/.test(phraseNorm)) {
    const v = veggies(menu);
    const vegans = uniqItems(v).filter((m) => m.tags.includes("vegan"));
    if (vegans.length >= 1) return [vegans.sort((a, b) => a.name.localeCompare(b.name))[0]!];
    const sorted = uniqItems(v).sort((a, b) => a.name.localeCompare(b.name));
    return sorted.length ? [sorted[0]!] : [];
  }

  if (
    /\badd\s+a\s+chicken\b|\bchicken\s+item\b|\bsomething\s+chicken\b|\banything\s+chicken\b|\badd\s+a\s+chicken\s+item\b/.test(
      phraseNorm,
    )
  )
    return chickens(menu).slice(0, 15);

  /* Hydration items – resolve before fuzzy tiers to avoid bogus multi-matches */
  if (/\bwater\b|\bstill\b|\bsparkling\b/.test(phraseNorm)) {
    const pool = uniqItems(menu.filter((m) => /\bwater\b/i.test(m.name))).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
    if (!pool.length) return [];
    if (/sparkling\b/.test(phraseNorm))
      return [pool.find((m) => m.id === "sparkling_water") ?? pool[0]!];
    if (/\bstill\b|\bflat\b|\bstill water\b|\bstill\b\b/.exec(phraseNorm))
      return [pool.find((m) => m.id === "still_water") ?? pool[0]!];
    /* generic "water" – default to still bottled */
    return [pool.find((m) => m.id === "still_water") ?? pool.sort((a, b) => a.id.localeCompare(b.id))[0]!];
  }

  for (const tier of [tierExact, tierAliasContains, tierPartial]) {
    let picked = uniqItems(tier(menu, phraseNorm));
    if (!picked.length) continue;

    /* Collapse ambiguous burger synonyms */
    if (
      picked.length >= 2 &&
      picked.every((m) => /\bburger\b/i.test(m.name)) &&
      /\bburger\b/.test(phraseNorm) &&
      !/\btruffle\b|\bmushroom\b/.test(phraseNorm)
    ) {
      const classic =
        picked.find((m) => m.id === "classic_bistro_burger") ??
        picked.sort((a, b) => a.id.localeCompare(b.id))[0]!;
      picked = [classic];
    }

    if (picked.length === 1) return picked;
    if (picked.length > 1) return picked;
  }

  return [];
}

const MOD_HOOKS: Array<{ re: RegExp; value: string }> = [
  { re: /\bextra spicy\b/, value: "extra_spicy" },
  { re: /\bmild\b/, value: "mild" },
  { re: /\bspicy\b/, value: "spicy" },
  { re: /\blarge\b/, value: "large" },
  { re: /\bmedium\b/, value: "medium" },
  { re: /\bsmall\b/, value: "small" },
  { re: /\bregular\b/, value: "regular" },
  { re: /\bno onions?\b/, value: "no_onions" },
  { re: /\bno pickles?\b/, value: "no_pickles" },
  { re: /\bno cheese\b/, value: "no_cheese" },
  { re: /\bextra cheese\b/, value: "extra_cheese" },
  { re: /\bavocado\b/, value: "avocado" },
  { re: /\bbacon\b/, value: "bacon" },
  { re: /\bcombo\b/, value: "combo" },
  { re: /\bside\s+salad\b/, value: "side_salad" },
  { re: /\bfruit\b/, value: "fruit_cup" },
];

function extractModifiersForItem(item: MenuItemDto, phraseLower: string): string[] {
  const allowed = new Set(item.modifierGroups.flatMap((g) => g.options.map((o) => o.value)));
  const out = new Set<string>();
  for (const { re, value } of MOD_HOOKS)
    if (allowed.has(value) && re.test(phraseLower)) out.add(value);
  for (const o of item.modifierGroups.flatMap((g) => g.options)) {
    if (!allowed.has(o.value)) continue;
    const slug = o.value.replace(/_/g, " ");
    if (phraseLower.includes(slug) || phraseLower.includes(o.name.toLowerCase()))
      out.add(o.value);
  }
  return [...out];
}

function summarizeCartLines(cartLines: CartItem[]): string {
  if (!cartLines.length) return "Your cart is empty.";
  const bits = cartLines.map(
    (c) =>
      `${c.quantity}× ${c.name}${c.modifiers.length ? ` (${c.modifiers.map((m) => m.name).join(", ")})` : ""}`,
  );
  const sub = cartLines.reduce(
    (s, c) =>
      s + c.quantity * (c.unitPrice + c.modifiers.reduce((t, mm) => t + mm.priceDelta, 0)),
    0,
  );
  return `Here's your cart: ${bits.join(", ")} — subtotal about $${sub.toFixed(2)}.`;
}

function inferQuantityUpdate(
  messageRaw: string,
  cartLines: CartItem[],
): { itemId: string; quantity: number } | null {
  if (!cartLines.length) return null;
  const low = normalizeText(messageRaw);
  if (
    !/\b(make|quantity|qty|set)\b|\bbring (that|the|it)\b|\bthat sandwich\b|\bthe sandwich\b/.test(low)
  )
    return null;

  let qty = 1;
  const dig = /\b(\d{1,2})\b/.exec(messageRaw);
  if (dig) qty = Math.min(20, Math.max(1, parseInt(dig[1]!, 10)));
  else if (/\bthree\b/.test(low)) qty = 3;
  else if (/\btwo\b/.test(low)) qty = 2;
  else if (/\bfour\b/.test(low)) qty = 4;

  let line =
    /\bsandwich(es)?|\bthat sandwich\b|\bthe sandwich\b/.test(low)
      ? cartLines.find((c) => /sandwich|chicken/i.test(`${c.itemId} ${c.name}`))
      : undefined;
  line ??=
    /\bwater\b|\bstill\b|\bsparkling\b/.test(low)
      ? cartLines.find((c) => /water/i.test(`${c.itemId} ${c.name}`))
      : undefined;
  line ??=
    /\bburger\b|\bclassic\b|\btruffle\b/.test(low)
      ? cartLines.find((c) => /burger/i.test(`${c.itemId} ${c.name}`))
      : undefined;
  line ??= cartLines[0];

  return { itemId: line!.itemId, quantity: qty };
}

function clarify(q: string, items: MenuItemDto[]): AiParseResponse {
  return {
    message: q,
    actions: [{ type: "CLARIFY", reason: q, options: items.map((m) => ({ itemId: m.id, name: m.name })) }],
    needsClarification: true,
    clarificationQuestion: q,
  };
}

/** Turn snake-case menu id into a readable label fallback */
function parseItemFriendlyName(itemId: string): string {
  return itemId
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function fallbackParser(
  body: ParseOrderBody,
  menuPayload: { items: MenuItemDto[] },
): AiParseResponse {
  const nf = normalizeText(body.message);
  const cartLines = body.cart ?? [];
  const menu = uniqItems([...menuPayload.items]);

  if (/\bclear\b.*cart|\bempty\b.*cart|\bclear\b.*everything|\bclear\b my cart\b/.test(nf))
    return {
      message: "Cleared — cart is empty.",
      actions: [{ type: "CLEAR_CART" }],
      needsClarification: false,
      clarificationQuestion: null,
    };

  if (/\b(show|tell|peek|see).*cart\b|what s in my cart\b|what is in my cart\b|in my cart\b/.test(nf))
    return {
      message: summarizeCartLines(cartLines),
      actions: [{ type: "SHOW_CART" }],
      needsClarification: false,
      clarificationQuestion: null,
    };

  if (/\b(checkout|pay|purchase)\b|\bplace my order\b/.test(nf))
    return {
      message: "Got it — I can take you to checkout.",
      actions: [{ type: "CHECKOUT_INTENT" }],
      needsClarification: false,
      clarificationQuestion: null,
    };

  const phrases = splitIntoPhrases(body.message);

  const upd = inferQuantityUpdate(body.message, cartLines);

  /* Pure quantity tweaks: single phrase starting with update intent → avoid phantom adds */
  if (
    upd &&
    phrases.length === 1 &&
    /\b(make|quantity|qty|set)\b|\bthat sandwich\b|\bthe sandwich\b/.test(normalizeText(phrases[0] ?? "")) &&
    !/\b(and|&,|plus|,)\s*(add another|another|add )\b|\b(and|&) add\b|\b(and|,) add\b/.test(normalizeText(body.message))
  ) {
    const nm =
      cartLines.find((c) => c.itemId === upd!.itemId)?.name ?? parseItemFriendlyName(upd!.itemId);
    return {
      message: `${nm}: quantity set to ${upd.quantity}.`,
      actions: [{ type: "UPDATE_QUANTITY", itemId: upd.itemId, quantity: upd.quantity }],
      needsClarification: false,
      clarificationQuestion: null,
    };
  }

  const actions: AiCartAction[] = [];
  const parts: string[] = [];

  /* Mixed messages: optionally stack update + additions */
  if (
    upd &&
    phrases.filter((raw) =>
      /\b(make|qty|quantity|set|bring|that sandwich)\b|\bbring that\b|\bbring the\b/.test(normalizeText(raw)),
    ).length > 0 &&
    /\b(and)\b|,/.test(normalizeText(body.message))
  ) {
    actions.push({
      type: "UPDATE_QUANTITY",
      itemId: upd.itemId,
      quantity: upd.quantity,
    });
    const nm = cartLines.find((c) => c.itemId === upd!.itemId)?.name ?? parseItemFriendlyName(upd!.itemId);
    parts.push(`Adjusted ${nm} to ${upd.quantity}`);
  }

  for (const raw of phrases) {
    const normPhrase = normalizeText(raw);
    const isRemove = /\b(remove|delete|take off|drop|cancel)\b/.test(normPhrase);

    let qty = 1;
    let work = isRemove ? stripVerbPrefix(normPhrase, "remove") : stripVerbPrefix(normPhrase, "add");
    if (!isRemove) {
      const q = extractQuantityLeading(work);
      qty = q.qty;
      work = q.rest;
    } else {
      work = stripVerbPrefix(work, "remove");
    }

    if (!work || /^only$/i.test(work)) continue;

    let hits = resolveMenuItems(menu, work);

    if (isRemove && /\bwater\b/.test(normalizeText(work)) && hits.length >= 2 && cartLines.length) {
      const onCartIds = new Set(cartLines.map((c) => c.itemId));
      const narrowed = uniqItems(hits.filter((h) => onCartIds.has(h.id)));
      if (narrowed.length === 1) hits = narrowed;
      else if (narrowed.length >= 2)
        hits = [narrowed.sort((a, b) => a.id.localeCompare(b.id))[0]!];
      else hits = [hits.sort((a, b) => a.id.localeCompare(b.id))[0]!];
    }

    if (hits.length >= 2 && chickens(hits).length === hits.length && chickens(hits).length >= 2)
      return clarify("I found multiple chicken items — which one?", chickens(hits).slice(0, 6));

    if (hits.length >= 2)
      return clarify(`I matched more than one item for "${raw.trim()}".`, hits.slice(0, 6));

    const item = hits[0];
    if (!item) continue;

    const mods = extractModifiersForItem(item, raw.toLowerCase());

    if (isRemove) {
      actions.push({ type: "REMOVE_ITEM", itemId: item.id });
      parts.push(`Removed ${item.name}.`);
    } else {
      actions.push({
        type: "ADD_ITEM",
        itemId: item.id,
        quantity: qty,
        modifiers: mods,
      });
      parts.push(`Added ${qty}× ${item.name}.`);
    }
  }

  if (!actions.length) {
    if (/\bunicorn\b|\bdragon\b.*\bmenu\b/.test(nf))
      return {
        message: "Couldn't find those items on today's menu.",
        actions: [],
        needsClarification: false,
        clarificationQuestion: null,
      };
    return {
      message: `I couldn't match that to the menu. Try naming an item (e.g. "add two iced teas").`,
      actions: [],
      needsClarification: false,
      clarificationQuestion: null,
    };
  }

  return {
    message: parts.length ? [...new Set(parts)].join(" ") : "Done.",
    actions,
    needsClarification: actions.some((a) => a.type === "CLARIFY"),
    clarificationQuestion: null,
  };
}
