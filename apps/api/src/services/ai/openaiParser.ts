import OpenAI from "openai";
import type { AiParseResponse, MenuItemDto, ParseOrderBody } from "@intelligent-bistro/shared";
import { AiParseResponseSchema } from "@intelligent-bistro/shared";
import { fallbackParser } from "./fallbackParser.js";

function compactMenuJson(items: MenuItemDto[]) {
  return items.map((i) => ({
    id: i.id,
    name: i.name,
    aliases: i.aliases,
    tags: i.tags,
    spiceLevel: i.spiceLevel,
    modifiers: i.modifierGroups.flatMap((g) =>
      g.options.map((o) => ({ groupId: g.id, groupName: g.name, value: o.value })),
    ),
  }));
}

export async function openaiParserSafe(
  body: ParseOrderBody,
  items: MenuItemDto[],
): Promise<AiParseResponse | null> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return null;

  const client = new OpenAI({ apiKey, timeout: 8000 });
  const model = process.env.OPENAI_MODEL ?? "gpt-4o-mini";

  const SYSTEM = `
You translate bistro-order chat into JSON only.
RULES:
- Only use MENU item ids in ADD_ITEM REMOVE_ITEM MODIFY_ITEM UPDATE_QUANTITY.
- Modifiers MUST be ModifierOption.value strings from that item ONLY.
- If multiple menu items equally match → single CLARIFY action with concrete options array.
- Prefer ADD_ITEM REMOVE_ITEM CLEAR_CART SHOW_CART CHECKOUT_INTENT UPDATE_QUANTITY MODIFY_ITEM.
Return JSON strictly matching AiParseResponse:
{ "message": string, "actions": [...discriminated], "needsClarification": boolean, "clarificationQuestion": string|null }
`;

  try {
    const raw = await client.chat.completions.create({
      model,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM },
        {
          role: "user",
          content: `
MENU:${JSON.stringify(compactMenuJson(items))}

CART:${JSON.stringify(body.cart)}

USER:${body.message}
`.trim(),
        },
      ],
    });

    const text = raw.choices[0]?.message?.content ?? "";
    const parsed = AiParseResponseSchema.safeParse(JSON.parse(text));
    if (!parsed.success) return null;

    const fixed = AiParseResponseSchema.parse(parsed.data) as AiParseResponse;
    return fixed;
  } catch (e) {
    console.warn(
      "[openai-parse] upstream call failed (using fallback when combined with rule parser):",
      e instanceof Error ? e.message : e,
    );
    return null;
  }
}
