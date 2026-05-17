import type {
  AiCartAction,
  AiParseResponse,
  ParseOrderBody,
  ViridoRequest,
} from "@virido/shared";

import { respondToViridoMessage } from "../virido/respond.js";

/**
 * Legacy `/api/ai/parse-order` adapter. We funnel through the Virido pipeline so
 * there is a single source of truth, then collapse the richer Virido response
 * back into the original AiParseResponse shape consumed by older clients.
 */
export async function parseOrder(body: ParseOrderBody): Promise<AiParseResponse> {
  const req: ViridoRequest = {
    chatId: "compat-parse-order",
    linkedDraftCartIds: [],
    clientProfile: {},
    userMessage: body.message,
    currentCart: body.cart,
    draftCarts: [],
    selectedCartItem: null,
    pendingClarification: null,
    conversationHistory: [],
  };

  const v = await respondToViridoMessage(req, null);

  const actions: AiCartAction[] = [...v.cartActions];

  // Promote pending clarification back into a CLARIFY action so legacy clients
  // still get a single-action signal and a clarificationQuestion they can render.
  if (v.pendingClarification && v.pendingClarification.question) {
    actions.push({
      type: "CLARIFY",
      reason: v.pendingClarification.question,
      options: [],
    });
  }

  return {
    message: v.message,
    actions,
    needsClarification: Boolean(v.pendingClarification),
    clarificationQuestion: v.pendingClarification?.question ?? v.nextQuestion ?? null,
  };
}
