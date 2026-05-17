import type { AuthUser, ViridoRequest, ViridoResponse } from "@virido/shared";

import { updateUserDeliveryFromVirido } from "../auth.service.js";
import { getFullMenuJson } from "../menu.service.js";
import { viridoFallback, VIRIDO_SAFE_FALLBACK_MESSAGE } from "./fallbackReasoner.js";
import { viridoOpenaiSafe } from "./openaiReasoner.js";
import type { ValidatedViridoPack } from "./validate.js";
import { validateViridoResponse } from "./validate.js";

function safeFallbackResponse(): ViridoResponse {
  return {
    message: VIRIDO_SAFE_FALLBACK_MESSAGE,
    cartActions: [],
    selectedItemUpdate: { cartItemId: null, action: "keep" },
    pendingClarification: null,
    isOrderComplete: false,
    checkoutReady: false,
    nextQuestion: null,
    confidence: 0.1,
    intentCategory: "general_conversation",
    estimatedOrderPrepMinutes: null,
    kitchenPrepMinutes: null,
    deliveryBufferMinutes: null,
    profileApplied: false,
    needsDeliveryProfile: false,
  };
}

async function finalizePack(
  req: ViridoRequest,
  sessionUser: AuthUser | null,
  pack: ValidatedViridoPack,
): Promise<ViridoResponse> {
  let mergedUser = sessionUser;
  let profileApplied = false;

  if (sessionUser && pack.profilePatch && Object.keys(pack.profilePatch).length > 0) {
    mergedUser = await updateUserDeliveryFromVirido(sessionUser.id, pack.profilePatch);
    profileApplied = true;
  }

  const effectiveAddr =
    mergedUser?.deliveryAddress?.trim() ||
    req.clientProfile?.deliveryAddress?.trim() ||
    "";

  return {
    ...pack.response,
    profileApplied,
    needsDeliveryProfile: Boolean(sessionUser && !effectiveAddr),
    ...(sessionUser && mergedUser
      ? {
          deliverySnapshot: {
            deliveryAddress: mergedUser.deliveryAddress ?? null,
            deliveryInstructions: mergedUser.deliveryInstructions ?? null,
          },
        }
      : {}),
  };
}

export async function respondToViridoMessage(
  req: ViridoRequest,
  sessionUser: AuthUser | null,
): Promise<ViridoResponse> {
  const { items } = await getFullMenuJson();

  let raw: unknown = null;

  if (process.env.OPENAI_API_KEY?.trim()) {
    raw = await viridoOpenaiSafe(req, items, sessionUser);
  }

  if (!raw) {
    try {
      raw = viridoFallback(req, items);
    } catch (e) {
      console.error("[virido] fallback reasoner threw:", e);
      return safeFallbackResponse();
    }
  }

  try {
    const pack = validateViridoResponse(raw, req, items);
    return finalizePack(req, sessionUser, pack);
  } catch (e) {
    console.error("[virido] validation failed, retrying with fallback:", e);
    try {
      const retry = viridoFallback(req, items);
      const pack = validateViridoResponse(retry, req, items);
      return finalizePack(req, sessionUser, pack);
    } catch (e2) {
      console.error("[virido] fallback retry failed:", e2);
      return safeFallbackResponse();
    }
  }
}
