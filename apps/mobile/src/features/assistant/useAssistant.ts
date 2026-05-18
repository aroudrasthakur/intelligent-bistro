import { useMutation } from "@tanstack/react-query";
import type {
  AiCartAction,
  AssistantRecommendBody,
  AssistantRecommendResponse,
  ViridoConversationTurn,
  ViridoRequest,
  ViridoResponse,
} from "@virido/shared";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";

import { fetchJson } from "../../lib/api";
import { randomId } from "../../lib/randomId";
import { useAuthStore } from "../auth/auth.store";
import { useCartStore } from "../cart/cart.store";
import { useMenu } from "../menu/useMenu";
import { useNearbyRestaurants } from "../restaurants/useNearbyRestaurants";
import {
  useAssistantSessionsStore,
  type AssistantChatTurn,
} from "./assistantSessions.store";

const SAFE_FALLBACK_MESSAGE =
  "Sorry, I had trouble with that. Could you say it one more time?";
const MAX_USER_INPUT = 2000;
const HISTORY_LIMIT = 8;

export type EtaSummary = {
  total: number | null;
  kitchen: number | null;
  delivery: number | null;
};

export function useViridoMessage() {
  return useMutation({
    mutationFn: async (payload: ViridoRequest) =>
      fetchJson<ViridoResponse>("/api/virido/message", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
  });
}

export function useRestaurantRecommendationMessage() {
  return useMutation({
    mutationFn: async (payload: AssistantRecommendBody) =>
      fetchJson<AssistantRecommendResponse>("/api/assistant/recommend", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
  });
}

function viridoWireFallback(): ViridoResponse {
  return {
    message: SAFE_FALLBACK_MESSAGE,
    cartActions: [],
    selectedItemUpdate: { cartItemId: null, action: "keep" },
    pendingClarification: null,
    isOrderComplete: false,
    checkoutReady: false,
    nextQuestion: null,
    confidence: 0,
    intentCategory: "general_conversation",
    estimatedOrderPrepMinutes: null,
    kitchenPrepMinutes: null,
    deliveryBufferMinutes: null,
    profileApplied: false,
    needsDeliveryProfile: false,
  };
}

function friendlyError(err: unknown): string {
  if (!(err instanceof Error)) return "Something went wrong. Please try again.";
  const msg = err.message;
  if (/timed out/i.test(msg)) return "The request timed out. Check your connection and retry.";
  if (/network request failed|failed to fetch/i.test(msg))
    return "Couldn't reach the server. Check your connection and try again.";
  if (/expected json/i.test(msg)) return "The server returned an unexpected response. Please retry.";
  if (/^request failed/i.test(msg)) return msg.replace(/^Request failed.*?:\s*/i, "");
  return msg.slice(0, 240);
}

function wantsRestaurantRecommendation(message: string): boolean {
  const m = message.toLowerCase();
  if (/\b(add|remove|cart|checkout|order|buy|place|customize|modifier|quantity)\b/.test(m)) return false;
  return /\b(recommend|suggest|where should|restaurant|nearby|healthy|spicy|cheap|budget|fast|quick)\b/.test(m);
}

function formatRecommendationText(
  response: AssistantRecommendResponse,
  restaurants: AssistantRecommendBody["restaurants"],
): string {
  const byId = new Map(restaurants.map((restaurant) => [restaurant.id, restaurant]));
  const lines = response.recommendations
    .map((rec, index) => {
      const restaurant = byId.get(rec.restaurantId);
      if (!restaurant) return null;
      return `${index + 1}. ${restaurant.name} - ${rec.reason} (${Math.round(rec.confidence * 100)}% confidence)`;
    })
    .filter((line): line is string => Boolean(line));

  return lines.length ? `${response.reply}\n\n${lines.join("\n")}` : response.reply;
}

/**
 * High-level chat orchestrator. Owns send/retry/regenerate/clear and applies
 * Virido response side effects (cart actions, profile snapshot, ETA, checkout nav).
 */
export function useAssistant() {
  const menuQuery = useMenu();
  const items = menuQuery.data?.items ?? [];
  const nearbyDiscovery = useNearbyRestaurants("");
  const recommendationLocation = nearbyDiscovery.location.data;
  const recommendationRestaurants = useMemo(
    () => nearbyDiscovery.nearby.data?.restaurants ?? [],
    [nearbyDiscovery.nearby.data?.restaurants],
  );

  const cart = useCartStore((s) => s.items);
  const selectedCartItemId = useCartStore((s) => s.selectedCartItemId);
  const pendingClarification = useCartStore((s) => s.pendingClarification);

  const viewer = useAuthStore((s) => s.user);

  const chats = useAssistantSessionsStore((s) => s.chats);
  const activeChatId = useAssistantSessionsStore((s) => s.activeChatId);
  const ensureReady = useAssistantSessionsStore((s) => s.ensureReady);
  const createChat = useAssistantSessionsStore((s) => s.createChat);
  const selectChat = useAssistantSessionsStore((s) => s.selectChat);
  const clearChat = useAssistantSessionsStore((s) => s.clearChat);

  const turns = useMemo<AssistantChatTurn[]>(() => {
    if (!activeChatId) return [];
    return chats[activeChatId]?.turns ?? [];
  }, [activeChatId, chats]);

  const activeTitle = activeChatId ? chats[activeChatId]?.title ?? "Chat" : "Chat";

  const viridoMutation = useViridoMessage();
  const recommendationMutation = useRestaurantRecommendationMessage();
  const isPending = viridoMutation.isPending || recommendationMutation.isPending;

  const [lastEta, setLastEta] = useState<EtaSummary | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);

  useEffect(() => {
    ensureReady();
  }, [ensureReady]);

  useEffect(() => {
    setLastEta(null);
    setBannerError(null);
  }, [activeChatId]);

  const selectedLine = useMemo(() => {
    if (!selectedCartItemId) return null;
    return cart.find((c) => c.cartItemId === selectedCartItemId) ?? null;
  }, [cart, selectedCartItemId]);

  const buildRecentHistory = useCallback((): ViridoConversationTurn[] => {
    const sid = useAssistantSessionsStore.getState().activeChatId;
    if (!sid) return [];
    const list = useAssistantSessionsStore.getState().chats[sid]?.turns ?? [];
    return list
      .filter((t) => t.status === "sent" && (t.role === "user" || t.role === "assistant"))
      .slice(-HISTORY_LIMIT)
      .map((t) => ({ role: t.role as "user" | "assistant", text: t.text }));
  }, []);

  const buildRequest = useCallback(
    (chatId: string, message: string): ViridoRequest => {
      const draftWire = useCartStore.getState().getDraftWireForVirido();
      const draftIdsOnDevice = draftWire.map((d) => d.id);
      const linkedStored =
        useAssistantSessionsStore.getState().chats[chatId]?.linkedDraftCartIds ?? [];
      const linkedDraftCartIds = [...new Set([...linkedStored, ...draftIdsOnDevice])];

      const summaryDraftNote =
        linkedDraftCartIds.length > 0
          ? `Draft ids touched in thread: ${linkedDraftCartIds.slice(0, 8).join(", ")}${linkedDraftCartIds.length > 8 ? "…" : ""}.`
          : "No draft carts linked yet.";

      const chatSummary = `${activeTitle}. ${summaryDraftNote}`;

      return {
        chatId,
        chatSummary,
        linkedDraftCartIds,
        clientProfile: {
          deliveryAddress: viewer?.deliveryAddress ?? null,
          deliveryInstructions: viewer?.deliveryInstructions ?? null,
        },
        userMessage: message,
        currentCart: cart,
        draftCarts: draftWire,
        selectedCartItem: selectedLine
          ? {
              cartItemId: selectedLine.cartItemId,
              itemId: selectedLine.itemId,
              name: selectedLine.name,
            }
          : null,
        pendingClarification: pendingClarification ?? null,
        conversationHistory: buildRecentHistory(),
      };
    },
    [activeTitle, buildRecentHistory, cart, pendingClarification, selectedLine, viewer],
  );

  const handleAssistant = useCallback(
    (
      res: ViridoResponse,
      chatId: string,
      placeholderId: string,
      draftIdsOnDevice: string[],
    ) => {
      const cartStore = useCartStore.getState();
      if (res.cartActions.length) {
        cartStore.applyAiActions(res.cartActions, items);
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }

      cartStore.applySelectedItemUpdate(res.selectedItemUpdate);
      cartStore.setPendingClarification(res.pendingClarification);

      useAssistantSessionsStore.getState().mergeLinkedDrafts(chatId, draftIdsOnDevice);

      useAssistantSessionsStore.getState().patchTurn(chatId, placeholderId, {
        status: "sent",
        pending: false,
        text: res.message?.trim() || SAFE_FALLBACK_MESSAGE,
      });

      setLastEta({
        total: res.estimatedOrderPrepMinutes ?? null,
        kitchen: res.kitchenPrepMinutes ?? null,
        delivery: res.deliveryBufferMinutes ?? null,
      });

      if (viewer && res.deliverySnapshot) {
        useAuthStore.getState().mergeDeliverySnapshot(res.deliverySnapshot);
      }

      const goCheckout =
        res.checkoutReady &&
        res.cartActions.some((a: AiCartAction) => a.type === "CHECKOUT_INTENT");
      if (goCheckout) {
        setTimeout(() => router.push("/cart"), 400);
      }
    },
    [items, viewer],
  );

  /**
   * Send a user message. Optimistic user turn + pending assistant placeholder.
   * If the request fails, the assistant placeholder is marked `error` and a
   * retry handle is preserved (the original userTurnId is attached).
   */
  const send = useCallback(
    async (rawMessage: string) => {
      const message = rawMessage.trim().slice(0, MAX_USER_INPUT);
      if (!message) return;
      if (isPending) return;

      useAssistantSessionsStore.getState().ensureReady();
      const chatId = useAssistantSessionsStore.getState().activeChatId;
      if (!chatId) return;

      setBannerError(null);

      const userTurnId = randomId();
      const placeholderId = randomId();
      const store = useAssistantSessionsStore.getState();

      store.appendTurn(chatId, {
        id: userTurnId,
        role: "user",
        text: message,
        status: "sent",
      });
      store.maybeSetTitleFromFirstUserMessage(chatId, message);
      store.appendTurn(chatId, {
        id: placeholderId,
        role: "assistant",
        text: "",
        status: "sending",
        userTurnId,
        pending: true,
      });

      if (wantsRestaurantRecommendation(message)) {
        if (recommendationLocation?.status !== "granted" || recommendationRestaurants.length === 0) {
          const text =
            recommendationLocation?.status === "denied"
              ? "Enable location to find restaurants near you, then I can recommend from the live nearby list."
              : recommendationLocation?.status === "error"
                ? recommendationLocation.message
                : "I am still loading nearby restaurants. Try again after the list finishes refreshing.";
          store.patchTurn(chatId, placeholderId, {
            status: "sent",
            pending: false,
            text,
          });
          return;
        }

        try {
          const res = await recommendationMutation.mutateAsync({
            message,
            location: {
              lat: recommendationLocation.lat,
              lng: recommendationLocation.lng,
            },
            restaurants: recommendationRestaurants,
          });
          store.patchTurn(chatId, placeholderId, {
            status: "sent",
            pending: false,
            text: formatRecommendationText(res, recommendationRestaurants),
          });
          setLastEta(null);
          return;
        } catch (e) {
          const msg = friendlyError(e);
          useAssistantSessionsStore.getState().markTurnError(chatId, placeholderId, msg);
          setBannerError(msg);
          return;
        }
      }

      try {
        const draftWire = useCartStore.getState().getDraftWireForVirido();
        const payload = buildRequest(chatId, message);
        const res = await viridoMutation.mutateAsync(payload);
        handleAssistant(
          res,
          chatId,
          placeholderId,
          draftWire.map((d) => d.id),
        );
      } catch (e) {
        const msg = friendlyError(e);
        useAssistantSessionsStore.getState().markTurnError(chatId, placeholderId, msg);
        setBannerError(msg);
      }
    },
    [
      buildRequest,
      handleAssistant,
      isPending,
      recommendationLocation,
      recommendationMutation,
      recommendationRestaurants,
      viridoMutation,
    ],
  );

  /**
   * Retry the request that produced an errored assistant turn. We re-send the
   * original user message verbatim and reuse the same placeholder turn.
   */
  const retry = useCallback(
    async (assistantTurnId: string) => {
      if (isPending) return;
      const chatId = useAssistantSessionsStore.getState().activeChatId;
      if (!chatId) return;

      const t = (useAssistantSessionsStore.getState().chats[chatId]?.turns ?? []).find(
        (x) => x.id === assistantTurnId,
      );
      if (!t || !t.userTurnId) return;
      const userTurn = (useAssistantSessionsStore.getState().chats[chatId]?.turns ?? []).find(
        (x) => x.id === t.userTurnId,
      );
      if (!userTurn) return;

      setBannerError(null);
      useAssistantSessionsStore.getState().patchTurn(chatId, assistantTurnId, {
        status: "sending",
        text: "",
        errorMessage: undefined,
        pending: true,
      });

      const draftWire = useCartStore.getState().getDraftWireForVirido();
      const payload = buildRequest(chatId, userTurn.text);

      try {
        const res = await viridoMutation.mutateAsync(payload);
        handleAssistant(
          res,
          chatId,
          assistantTurnId,
          draftWire.map((d) => d.id),
        );
      } catch (e) {
        const msg = friendlyError(e);
        useAssistantSessionsStore.getState().markTurnError(chatId, assistantTurnId, msg);
        setBannerError(msg);
      }
    },
    [buildRequest, handleAssistant, isPending, viridoMutation],
  );

  /** Re-run the most recent user message (regenerate the latest assistant reply). */
  const regenerateLast = useCallback(async () => {
    if (isPending) return;
    const chatId = useAssistantSessionsStore.getState().activeChatId;
    if (!chatId) return;
    const list = useAssistantSessionsStore.getState().chats[chatId]?.turns ?? [];
    const lastUser = [...list].reverse().find((t) => t.role === "user");
    if (!lastUser) return;
    await send(lastUser.text);
  }, [isPending, send]);

  const dismissBanner = useCallback(() => setBannerError(null), []);

  return {
    activeChatId,
    activeTitle,
    chats,
    turns,
    isPending,
    lastEta,
    bannerError,
    viewer,
    send,
    retry,
    regenerateLast,
    dismissBanner,
    selectChat,
    createChat,
    clearChat,
    ensureReady,
  };
}
