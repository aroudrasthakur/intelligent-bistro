import type { AiParseResponse, ParseOrderBody } from "@intelligent-bistro/shared";
import { AiParseResponseSchema } from "@intelligent-bistro/shared";
import { getFullMenuJson } from "../menu.service.js";
import { fallbackParser } from "./fallbackParser.js";
import { openaiParserSafe } from "./openaiParser.js";
import { validateActionsAgainstMenu } from "./validateActions.js";

export async function parseOrder(body: ParseOrderBody): Promise<AiParseResponse> {
  const { items } = await getFullMenuJson();
  let response: AiParseResponse | undefined;

  if (process.env.OPENAI_API_KEY?.trim())
    response = (await openaiParserSafe(body, items)) ?? undefined;

  if (!response) response = AiParseResponseSchema.parse(fallbackParser(body, { items }));

  try {
    return validateActionsAgainstMenu(AiParseResponseSchema.parse(response), items);
  } catch (e) {
    console.error(
      "[parse-order] validating model output failed — falling back to rule parser output:",
      e,
    );
    return validateActionsAgainstMenu(
      AiParseResponseSchema.parse(fallbackParser(body, { items })),
      items,
    );
  }
}