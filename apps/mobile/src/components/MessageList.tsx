import { ChevronDown } from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  FlatList,
  type ListRenderItemInfo,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  Text,
  View,
} from "react-native";

import { BistroTheme } from "../constants/theme";
import type { AssistantChatTurn } from "../features/assistant/assistantSessions.store";
import { iosRubberBandVerticalScrollProps } from "../lib/iosRubberBandScroll";
import ChatBubble from "./ChatBubble";

type Props = {
  turns: AssistantChatTurn[];
  onRetry?: (assistantTurnId: string) => void;
  emptySlot?: React.ReactNode;
};

const NEAR_BOTTOM_PX = 80;

/**
 * Renders a vertically-scrolling list of chat turns. Auto-scrolls only when
 * the user is near the bottom; otherwise shows a "Jump to latest" pill so
 * they can keep reading older messages without being yanked down.
 */
export default function MessageList({ turns, onRetry, emptySlot }: Props) {
  const listRef = useRef<FlatList<AssistantChatTurn>>(null);
  const [atBottom, setAtBottom] = useState(true);
  const lastIdRef = useRef<string | null>(null);

  const scrollToEnd = useCallback((animated = true) => {
    requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated }));
  }, []);

  useEffect(() => {
    const last = turns[turns.length - 1];
    if (!last) {
      lastIdRef.current = null;
      return;
    }
    if (last.id !== lastIdRef.current) {
      lastIdRef.current = last.id;
      if (atBottom) scrollToEnd(true);
    }
  }, [turns, atBottom, scrollToEnd]);

  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    const distanceFromBottom =
      contentSize.height - (contentOffset.y + layoutMeasurement.height);
    setAtBottom(distanceFromBottom <= NEAR_BOTTOM_PX);
  }, []);

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<AssistantChatTurn>) => (
      <ChatBubble turn={item} onRetry={onRetry} />
    ),
    [onRetry],
  );

  const isEmpty = turns.length === 0;

  return (
    <View className="flex-1">
      {isEmpty && emptySlot ? (
        <>{emptySlot}</>
      ) : (
        <FlatList
          ref={listRef}
          data={turns}
          renderItem={renderItem}
          keyExtractor={(t) => t.id}
          {...iosRubberBandVerticalScrollProps}
          keyboardShouldPersistTaps="handled"
          onScroll={onScroll}
          scrollEventThrottle={64}
          contentContainerStyle={{ paddingTop: 4, paddingBottom: 8 }}
          onContentSizeChange={() => {
            if (atBottom) scrollToEnd(false);
          }}
          removeClippedSubviews
          initialNumToRender={20}
          maxToRenderPerBatch={20}
          windowSize={11}
        />
      )}

      {!atBottom && !isEmpty ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Jump to latest message"
          onPress={() => {
            setAtBottom(true);
            scrollToEnd(true);
          }}
          className="absolute self-center bottom-2 flex-row items-center px-3 py-1.5 rounded-full bg-bistro-primary"
        >
          <Text className="text-bistro-bg text-xs mr-1">Jump to latest</Text>
          <ChevronDown color={BistroTheme.bg} size={14} />
        </Pressable>
      ) : null}
    </View>
  );
}
