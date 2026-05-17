import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { randomId } from "../../lib/randomId";

export type AssistantTurnRole = "user" | "assistant" | "system";
export type AssistantTurnStatus = "sending" | "sent" | "error";

export type AssistantChatTurn = {
  id: string;
  role: AssistantTurnRole;
  text: string;
  createdAt: number;
  status: AssistantTurnStatus;
  /** Set on assistant turns so we can retry the request that produced them. */
  userTurnId?: string;
  errorMessage?: string;
  /** @deprecated kept for back-compat with v1 persisted state. */
  pending?: boolean;
};

export type AssistantChatSession = {
  id: string;
  title: string;
  updatedAt: number;
  turns: AssistantChatTurn[];
  linkedDraftCartIds: string[];
};

const WELCOME_TEXT =
  "Hi, I'm Virido. Tell me what you'd like — I'll build the cart with you and ask if anything's missing.";

function welcomeTurn(): AssistantChatTurn {
  return {
    id: randomId(),
    role: "assistant",
    text: WELCOME_TEXT,
    createdAt: Date.now(),
    status: "sent",
  };
}

function newSession(title: string): AssistantChatSession {
  return {
    id: randomId(),
    title,
    updatedAt: Date.now(),
    turns: [welcomeTurn()],
    linkedDraftCartIds: [],
  };
}

type AssistantSessionsState = {
  chats: Record<string, AssistantChatSession>;
  activeChatId: string | null;

  ensureReady: () => void;
  createChat: () => string;
  selectChat: (chatId: string) => void;
  /** Removes all turns except a fresh welcome turn. */
  clearChat: (chatId: string) => void;
  appendTurn: (
    chatId: string,
    turn: Omit<AssistantChatTurn, "createdAt" | "status"> & {
      createdAt?: number;
      status?: AssistantTurnStatus;
    },
  ) => void;
  patchTurn: (chatId: string, turnId: string, patch: Partial<AssistantChatTurn>) => void;
  removeTurn: (chatId: string, turnId: string) => void;
  /** Marks a turn as errored with a user-facing message. */
  markTurnError: (chatId: string, turnId: string, errorMessage: string) => void;
  mergeLinkedDrafts: (chatId: string, draftIds: string[]) => void;
  maybeSetTitleFromFirstUserMessage: (chatId: string, message: string) => void;
};

export const useAssistantSessionsStore = create<AssistantSessionsState>()(
  persist(
    (set, get) => ({
      chats: {},
      activeChatId: null,

      ensureReady() {
        const { chats, activeChatId } = get();
        if (activeChatId && chats[activeChatId]) return;

        const session = newSession("Ordering");
        set({
          activeChatId: session.id,
          chats: { ...chats, [session.id]: session },
        });
      },

      createChat() {
        const session = newSession("New chat");
        set((s) => ({
          chats: { ...s.chats, [session.id]: session },
          activeChatId: session.id,
        }));
        return session.id;
      },

      selectChat(chatId) {
        const c = get().chats[chatId];
        if (!c) return;
        set({ activeChatId: chatId });
      },

      clearChat(chatId) {
        set((s) => {
          const c = s.chats[chatId];
          if (!c) return s;
          return {
            chats: {
              ...s.chats,
              [chatId]: {
                ...c,
                turns: [welcomeTurn()],
                updatedAt: Date.now(),
              },
            },
          };
        });
      },

      appendTurn(chatId, turn) {
        set((s) => {
          const c = s.chats[chatId];
          if (!c) return s;
          const filled: AssistantChatTurn = {
            createdAt: Date.now(),
            status: "sent",
            ...turn,
          };
          return {
            chats: {
              ...s.chats,
              [chatId]: {
                ...c,
                turns: [...c.turns, filled],
                updatedAt: Date.now(),
              },
            },
          };
        });
      },

      patchTurn(chatId, turnId, patch) {
        set((s) => {
          const c = s.chats[chatId];
          if (!c) return s;
          return {
            chats: {
              ...s.chats,
              [chatId]: {
                ...c,
                turns: c.turns.map((t) => (t.id === turnId ? { ...t, ...patch } : t)),
                updatedAt: Date.now(),
              },
            },
          };
        });
      },

      removeTurn(chatId, turnId) {
        set((s) => {
          const c = s.chats[chatId];
          if (!c) return s;
          return {
            chats: {
              ...s.chats,
              [chatId]: {
                ...c,
                turns: c.turns.filter((t) => t.id !== turnId),
                updatedAt: Date.now(),
              },
            },
          };
        });
      },

      markTurnError(chatId, turnId, errorMessage) {
        get().patchTurn(chatId, turnId, {
          status: "error",
          errorMessage,
          pending: false,
        });
      },

      mergeLinkedDrafts(chatId, draftIds) {
        if (!draftIds.length) return;
        set((s) => {
          const c = s.chats[chatId];
          if (!c) return s;
          const merged = [...new Set([...c.linkedDraftCartIds, ...draftIds])];
          return {
            chats: {
              ...s.chats,
              [chatId]: { ...c, linkedDraftCartIds: merged, updatedAt: Date.now() },
            },
          };
        });
      },

      maybeSetTitleFromFirstUserMessage(chatId, message) {
        const trimmed = message.trim();
        if (!trimmed) return;

        set((s) => {
          const c = s.chats[chatId];
          if (!c) return s;
          const userTurns = c.turns.filter((t) => t.role === "user");
          if (userTurns.length !== 1) return s;

          const title = trimmed.length > 42 ? `${trimmed.slice(0, 42)}…` : trimmed;
          return {
            chats: {
              ...s.chats,
              [chatId]: { ...c, title },
            },
          };
        });
      },
    }),
    {
      name: "ib.assistant.v1",
      version: 2,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({
        chats: s.chats,
        activeChatId: s.activeChatId,
      }),
      migrate: (persisted, fromVersion) => {
        if (!persisted || typeof persisted !== "object") return persisted as never;
        if (fromVersion >= 2) return persisted as never;

        const cast = persisted as { chats?: Record<string, AssistantChatSession> };
        const chats = cast.chats ?? {};
        const upgraded: Record<string, AssistantChatSession> = {};
        for (const [id, c] of Object.entries(chats)) {
          upgraded[id] = {
            ...c,
            turns: (c.turns ?? []).map((t) => ({
              ...t,
              createdAt: t.createdAt ?? c.updatedAt ?? Date.now(),
              status: t.status ?? (t.pending ? "sending" : "sent"),
            })),
          };
        }
        return { ...(persisted as object), chats: upgraded } as never;
      },
    },
  ),
);
