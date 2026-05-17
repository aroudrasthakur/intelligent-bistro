import OpenAI from "openai";
import type { AuthUser, MenuItemDto, ViridoRequest } from "@virido/shared";
import { ViridoLlmResponseSchema } from "@virido/shared";

import { VIRIDO_SYSTEM_PROMPT } from "./prompt.js";

function compactMenu(items: MenuItemDto[]) {
  return items.map((i) => ({
    id: i.id,
    name: i.name,
    description: i.description,
    approxPrepMinutes: i.approxPrepMinutes ?? 15,
    aliases: i.aliases,
    tags: i.tags,
    spiceLevel: i.spiceLevel,
    modifierGroups: i.modifierGroups.map((g) => ({
      groupId: g.id,
      name: g.name,
      required: g.required,
      minSelect: g.minSelect,
      maxSelect: g.maxSelect,
      options: g.options.map((o) => ({ value: o.value, name: o.name })),
    })),
  }));
}

function compactCart(cart: ViridoRequest["currentCart"]) {
  return cart.map((c) => ({
    cartItemId: c.cartItemId,
    itemId: c.itemId,
    name: c.name,
    quantity: c.quantity,
    modifiers: c.modifiers.map((m) => m.id),
    status: c.status ?? "complete",
    missingFields: c.missingFields ?? [],
  }));
}

function compactDrafts(drafts: ViridoRequest["draftCarts"]) {
  return drafts.map((d) => ({
    id: d.id,
    title: d.title,
    units: d.items.reduce((sum, line) => sum + line.quantity, 0),
    previewNames: d.items.slice(0, 8).map((l) => l.name),
  }));
}

export async function viridoOpenaiSafe(
  req: ViridoRequest,
  items: MenuItemDto[],
  sessionUser: AuthUser | null,
): Promise<unknown | null> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return null;

  const client = new OpenAI({ apiKey, timeout: 9000 });
  const model = process.env.OPENAI_MODEL ?? "gpt-4o-mini";

  const userPayload = {
    CHAT_ID: req.chatId,
    CHAT_SUMMARY: req.chatSummary ?? null,
    LINKED_DRAFT_IDS: req.linkedDraftCartIds ?? [],
    CLIENT_PROFILE_DEVICE: req.clientProfile ?? {},
    SESSION_ACCOUNT_DELIVERY: sessionUser
      ? {
          deliveryAddress: sessionUser.deliveryAddress ?? null,
          deliveryInstructions: sessionUser.deliveryInstructions ?? null,
        }
      : null,
    USER_MESSAGE: req.userMessage,
    SELECTED_ITEM: req.selectedCartItem,
    PENDING_CLARIFICATION: req.pendingClarification,
    CONVERSATION_HISTORY: req.conversationHistory.slice(-8),
    CART: compactCart(req.currentCart),
    DRAFT_CARTS: compactDrafts(req.draftCarts ?? []),
    MENU: compactMenu(items),
  };

  try {
    const raw = await client.chat.completions.create({
      model,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: VIRIDO_SYSTEM_PROMPT },
        { role: "user", content: JSON.stringify(userPayload) },
      ],
    });

    const text = raw.choices[0]?.message?.content ?? "";
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      return null;
    }

    const parsed = ViridoLlmResponseSchema.safeParse(json);
    if (!parsed.success) {
      console.warn(
        "[virido-openai] response schema failed:",
        parsed.error.issues.slice(0, 3),
      );
      return null;
    }
    return parsed.data;
  } catch (e) {
    console.warn(
      "[virido-openai] upstream call failed:",
      e instanceof Error ? e.message : e,
    );
    return null;
  }
}
