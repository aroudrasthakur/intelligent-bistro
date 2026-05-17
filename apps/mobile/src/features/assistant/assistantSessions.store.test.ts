import { beforeEach, describe, expect, it } from "vitest";

import { useAssistantSessionsStore } from "./assistantSessions.store";

function reset() {
  useAssistantSessionsStore.setState({ chats: {}, activeChatId: null });
}

describe("assistantSessions store", () => {
  beforeEach(reset);

  it("ensureReady creates a default session with a welcome turn", () => {
    useAssistantSessionsStore.getState().ensureReady();
    const { activeChatId, chats } = useAssistantSessionsStore.getState();
    expect(activeChatId).toBeTruthy();
    const chat = activeChatId ? chats[activeChatId] : undefined;
    expect(chat?.turns).toHaveLength(1);
    expect(chat?.turns[0]?.role).toBe("assistant");
    expect(chat?.turns[0]?.status).toBe("sent");
    expect(typeof chat?.turns[0]?.createdAt).toBe("number");
  });

  it("appendTurn fills createdAt and status defaults", () => {
    const id = useAssistantSessionsStore.getState().createChat();
    useAssistantSessionsStore.getState().appendTurn(id, {
      id: "u1",
      role: "user",
      text: "Hi Virido",
    });
    const turns = useAssistantSessionsStore.getState().chats[id]?.turns ?? [];
    const u = turns.find((t) => t.id === "u1");
    expect(u?.status).toBe("sent");
    expect(typeof u?.createdAt).toBe("number");
  });

  it("markTurnError flips status and stores message; patchTurn restores it", () => {
    const id = useAssistantSessionsStore.getState().createChat();
    useAssistantSessionsStore.getState().appendTurn(id, {
      id: "a1",
      role: "assistant",
      text: "",
      status: "sending",
      userTurnId: "u1",
    });

    useAssistantSessionsStore.getState().markTurnError(id, "a1", "Network down");
    let turn = useAssistantSessionsStore.getState().chats[id]?.turns.find((t) => t.id === "a1");
    expect(turn?.status).toBe("error");
    expect(turn?.errorMessage).toBe("Network down");

    useAssistantSessionsStore.getState().patchTurn(id, "a1", {
      status: "sent",
      text: "Hi!",
      errorMessage: undefined,
    });
    turn = useAssistantSessionsStore.getState().chats[id]?.turns.find((t) => t.id === "a1");
    expect(turn?.status).toBe("sent");
    expect(turn?.text).toBe("Hi!");
  });

  it("maybeSetTitleFromFirstUserMessage only renames on the first user turn", () => {
    const id = useAssistantSessionsStore.getState().createChat();
    useAssistantSessionsStore.getState().appendTurn(id, {
      id: "u1",
      role: "user",
      text: "two large fries",
    });
    useAssistantSessionsStore.getState().maybeSetTitleFromFirstUserMessage(id, "two large fries");
    expect(useAssistantSessionsStore.getState().chats[id]?.title).toBe("two large fries");

    useAssistantSessionsStore.getState().appendTurn(id, {
      id: "u2",
      role: "user",
      text: "and a coke",
    });
    useAssistantSessionsStore.getState().maybeSetTitleFromFirstUserMessage(id, "and a coke");
    expect(useAssistantSessionsStore.getState().chats[id]?.title).toBe("two large fries");
  });

  it("clearChat resets turns to a fresh welcome only", () => {
    const id = useAssistantSessionsStore.getState().createChat();
    useAssistantSessionsStore.getState().appendTurn(id, {
      id: "u1",
      role: "user",
      text: "hi",
    });
    useAssistantSessionsStore.getState().clearChat(id);
    const turns = useAssistantSessionsStore.getState().chats[id]?.turns ?? [];
    expect(turns).toHaveLength(1);
    expect(turns[0]?.role).toBe("assistant");
  });

  it("removeTurn drops a turn by id", () => {
    const id = useAssistantSessionsStore.getState().createChat();
    useAssistantSessionsStore.getState().appendTurn(id, { id: "u1", role: "user", text: "x" });
    useAssistantSessionsStore.getState().removeTurn(id, "u1");
    const turns = useAssistantSessionsStore.getState().chats[id]?.turns ?? [];
    expect(turns.find((t) => t.id === "u1")).toBeUndefined();
  });

  it("mergeLinkedDrafts dedupes ids", () => {
    const id = useAssistantSessionsStore.getState().createChat();
    useAssistantSessionsStore.getState().mergeLinkedDrafts(id, ["a", "b"]);
    useAssistantSessionsStore.getState().mergeLinkedDrafts(id, ["b", "c"]);
    expect(useAssistantSessionsStore.getState().chats[id]?.linkedDraftCartIds).toEqual([
      "a",
      "b",
      "c",
    ]);
  });
});
