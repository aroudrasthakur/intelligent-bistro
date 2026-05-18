import { ChevronDown, MessageSquarePlus, RotateCw, Sparkles, Trash2, X } from "lucide-react-native";
import { useMemo, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  View,
} from "react-native";

import ChatInput from "../src/components/ChatInput";
import EmptyChatState from "../src/components/EmptyChatState";
import ErrorBanner from "../src/components/ErrorBanner";
import MessageList from "../src/components/MessageList";
import { BistroTheme } from "../src/constants/theme";
import { useAssistant } from "../src/features/assistant/useAssistant";
import { useCartStore } from "../src/features/cart/cart.store";
import { iosRubberBandVerticalScrollProps } from "../src/lib/iosRubberBandScroll";

export default function AssistantScreen() {
  const {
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
  } = useAssistant();

  const cart = useCartStore((s) => s.items);
  const selectedCartItemId = useCartStore((s) => s.selectedCartItemId);
  const pendingClarification = useCartStore((s) => s.pendingClarification);
  const clearSelection = useCartStore((s) => s.clearSelection);

  const [chatPickerOpen, setChatPickerOpen] = useState(false);

  const sortedSessions = useMemo(
    () => Object.values(chats).sort((a, b) => b.updatedAt - a.updatedAt),
    [chats],
  );

  const selectedLine = useMemo(() => {
    if (!selectedCartItemId) return null;
    return cart.find((c) => c.cartItemId === selectedCartItemId) ?? null;
  }, [cart, selectedCartItemId]);

  const selectedLabel = useMemo(() => {
    if (!selectedLine) return null;
    const sameItem = cart.filter((c) => c.itemId === selectedLine.itemId);
    if (sameItem.length <= 1) return selectedLine.name;
    const idx = sameItem.findIndex((c) => c.cartItemId === selectedLine.cartItemId);
    return `${selectedLine.name} #${idx + 1}`;
  }, [cart, selectedLine]);

  const hasUserMessages = turns.some((t) => t.role === "user");
  const hasMessages = turns.length > 0;
  // Welcome turn alone shouldn't trigger the empty-state UI.
  const showEmpty = !hasUserMessages && turns.length <= 1;

  const lastErrorTurn = useMemo(
    () => [...turns].reverse().find((t) => t.role === "assistant" && t.status === "error"),
    [turns],
  );

  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 92 : 0}
    >
      <View className="flex-1 px-4 pb-4">
        <View className="flex-row items-center gap-2 mt-2 mb-2">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Open chat picker. Current chat: ${activeTitle}`}
            className="flex-row flex-1 items-center rounded-xl border border-bistro-line bg-bistro-card px-3 py-2"
            onPress={() => setChatPickerOpen(true)}
          >
            <Text className="text-bistro-primary font-semibold flex-1" numberOfLines={1}>
              {activeTitle}
            </Text>
            <ChevronDown color={BistroTheme.muted} size={18} />
          </Pressable>

          {hasMessages ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Regenerate last response"
              onPress={() => void regenerateLast()}
              disabled={isPending || !hasUserMessages}
              className={`rounded-xl border px-3 py-2 ${
                isPending || !hasUserMessages
                  ? "border-bistro-line/60 bg-bistro-card opacity-60"
                  : "border-bistro-line bg-bistro-card"
              }`}
            >
              <RotateCw color={BistroTheme.muted} size={18} />
            </Pressable>
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear current chat"
            onPress={() => activeChatId && clearChat(activeChatId)}
            disabled={isPending}
            className="rounded-xl border border-bistro-line bg-bistro-card px-3 py-2"
          >
            <Trash2 color={BistroTheme.muted} size={18} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Start a new chat"
            className="rounded-xl border border-bistro-line bg-bistro-card px-3 py-2"
            onPress={() => {
              createChat();
              setChatPickerOpen(false);
            }}
          >
            <MessageSquarePlus color={BistroTheme.accent} size={18} />
          </Pressable>
        </View>

        {viewer && !viewer.deliveryAddress?.trim() ? (
          <Text className="text-bistro-muted text-xs mb-2">
            No delivery address on your profile yet — tell Virido where to drop off or add it in
            Settings.
          </Text>
        ) : null}

        {lastEta?.total != null ? (
          <Text className="text-bistro-muted text-xs mb-2">
            Rough order ETA (prep + buffer): ~{lastEta.total} min
            {lastEta.kitchen != null && lastEta.delivery != null
              ? ` (${lastEta.kitchen} kitchen · ${lastEta.delivery} delivery buffer)`
              : ""}
          </Text>
        ) : null}

        {bannerError ? (
          <ErrorBanner
            message={bannerError}
            onRetry={lastErrorTurn ? () => void retry(lastErrorTurn.id) : undefined}
            onDismiss={dismissBanner}
          />
        ) : null}

        <MessageList
          turns={turns}
          onRetry={(id) => void retry(id)}
          emptySlot={showEmpty ? <EmptyChatState onPickPrompt={(t) => void send(t)} /> : null}
        />

        {pendingClarification?.options?.length ? (
          <View className="flex-row flex-wrap pb-2">
            <Text className="w-full text-bistro-muted text-xs mb-2">
              {pendingClarification.question ?? "Pick one"}
            </Text>
            {pendingClarification.options.map((o) => (
              <Pressable
                key={o}
                accessibilityRole="button"
                accessibilityLabel={`Pick ${o}`}
                className="px-3 py-1.5 mr-2 mb-2 rounded-full bg-bistro-primary"
                onPress={() => void send(o)}
              >
                <Text className="text-bistro-bg font-medium text-sm">{o}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        {selectedLabel ? (
          <View className="flex-row items-center bg-bistro-card border border-bistro-line rounded-full px-3 py-1.5 mb-2 self-start">
            <Text className="text-bistro-primary text-xs mr-2">
              Editing: <Text className="font-semibold">{selectedLabel}</Text>
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear selected item"
              onPress={clearSelection}
              hitSlop={8}
            >
              <X color={BistroTheme.muted} size={14} />
            </Pressable>
          </View>
        ) : null}

        <View className="flex-row items-center gap-2 pb-2">
          <Sparkles color={BistroTheme.accent} size={18} />
          <Text className="text-bistro-muted text-xs flex-1">
            {isPending
              ? "Virido is thinking…"
              : "Ask menu questions, timing, delivery notes, or cart changes — each chat keeps its own transcript."}
          </Text>
        </View>

        <ChatInput busy={isPending} onSend={(t) => void send(t)} />
      </View>

      <Modal
        visible={chatPickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setChatPickerOpen(false)}
      >
        <Pressable
          className="flex-1 bg-black/40 justify-end"
          onPress={() => setChatPickerOpen(false)}
        >
          <Pressable
            className="bg-bistro-bg rounded-t-3xl border-t border-bistro-line max-h-[70%] px-4 pt-4 pb-8"
            onPress={(e) => e.stopPropagation()}
          >
            <Text className="text-bistro-primary font-semibold text-lg mb-3">Your chats</Text>
            <FlatList
              data={sortedSessions}
              keyExtractor={(item) => item.id}
              {...iosRubberBandVerticalScrollProps}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Open chat: ${item.title}`}
                  className={`py-3 border-b border-bistro-line ${item.id === activeChatId ? "opacity-100" : "opacity-90"}`}
                  onPress={() => {
                    selectChat(item.id);
                    setChatPickerOpen(false);
                  }}
                >
                  <Text className="text-bistro-primary font-medium">{item.title}</Text>
                  <Text className="text-bistro-muted text-xs mt-1">
                    {item.linkedDraftCartIds.length
                      ? `${item.linkedDraftCartIds.length} linked draft${item.linkedDraftCartIds.length === 1 ? "" : "s"}`
                      : "No drafts linked"}
                  </Text>
                </Pressable>
              )}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </KeyboardAvoidingView>
  );
}
