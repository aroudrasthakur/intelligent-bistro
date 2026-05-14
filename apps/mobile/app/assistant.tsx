import type { AiCartAction, AiParseResponse } from "@intelligent-bistro/shared";
import { router } from "expo-router";
import { Sparkles } from "lucide-react-native";
import { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";

import AssistantActionCard from "../src/components/AssistantActionCard";
import ChatBubble from "../src/components/ChatBubble";
import ChatInput from "../src/components/ChatInput";
import SuggestedPromptChip from "../src/components/SuggestedPromptChip";
import { ASSISTANT_STARTER_PROMPTS, BistroTheme } from "../src/constants/theme";
import { useParseOrder } from "../src/features/assistant/useAssistant";
import { useCartStore } from "../src/features/cart/cart.store";
import { useMenu } from "../src/features/menu/useMenu";
import { randomId } from "../src/lib/randomId";

type Turn = {
  id: string;
  role: "user" | "assistant";
  text: string;
  actions?: AiCartAction[];
};

function actionableOnly(actions: AiCartAction[]): AiCartAction[] {
  return actions.filter(
    (a) =>
      a.type !== "CLARIFY" &&
      a.type !== "CHECKOUT_INTENT" &&
      a.type !== "SHOW_CART",
  );
}

export default function AssistantScreen() {
  const menuQuery = useMenu();
  const items = menuQuery.data?.items ?? [];
  const cart = useCartStore((s) => s.items);
  const applyAiActions = useCartStore((s) => s.applyAiActions);

  const parseMutation = useParseOrder();
  const scrollRef = useRef<ScrollView>(null);

  const [turns, setTurns] = useState<Turn[]>([
    {
      id: randomId(),
      role: "assistant",
      text: "You're dining with Intelligent Bistro tonight. Mention dishes, swaps, allergies, or say “checkout” whenever you're ready.",
    },
  ]);

  async function send(message: string) {
    const userTurn: Turn = { id: randomId(), role: "user", text: message };
    setTurns((t) => [...t, userTurn]);

    try {
      const parsed = await parseMutation.mutateAsync({ message, cart });
      handleAssistant(parsed);
    } catch (e) {
      console.error("[assistant] parse-order mutation failed:", e);
      handleAssistant({
        message: "I lost the signal to our kitchen concierge. Double-check Wi‑Fi and try once more.",
        actions: [],
        needsClarification: false,
        clarificationQuestion: null,
      });
    }
  }

  function handleAssistant(res: AiParseResponse) {
    applyAiActions(actionableOnly(res.actions), items);

    const navCheckout = res.actions.some((a) => a.type === "CHECKOUT_INTENT" || a.type === "SHOW_CART");
    if (navCheckout) router.push("/cart");

    setTurns((t) => [
      ...t,
      {
        id: randomId(),
        role: "assistant",
        text:
          res.needsClarification && res.clarificationQuestion?.trim()
            ? res.clarificationQuestion.trim()
            : res.message,
        actions: res.actions,
      },
    ]);

    requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
  }

  function onClarifyOption(name: string) {
    void send(`I'll take ${name}.`);
  }

  const clarifyTurn =
    turns[turns.length - 1]?.role === "assistant" &&
    turns[turns.length - 1]!.actions?.some((a) => a.type === "CLARIFY")
      ? turns[turns.length - 1]!
      : undefined;
  const clarify = clarifyTurn?.actions?.find(
    (a): a is Extract<AiCartAction, { type: "CLARIFY" }> => a.type === "CLARIFY",
  );

  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 92 : 0}
    >
      <View className="flex-1 px-4 pb-4">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-3 mt-2">
          {ASSISTANT_STARTER_PROMPTS.map((label) => (
            <SuggestedPromptChip key={label} label={label} onPress={() => void send(label)} />
          ))}
        </ScrollView>

        <ScrollView
          ref={scrollRef}
          className="flex-1"
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        >
          {turns.map((tr) => (
            <View key={tr.id}>
              <ChatBubble role={tr.role} text={tr.text} />
              {tr.role === "assistant" && tr.actions?.length ? (
                <AssistantActionCard actions={tr.actions} />
              ) : null}
            </View>
          ))}
        </ScrollView>

        {clarify?.options?.length ? (
          <View className="flex-row flex-wrap pb-3">
            <Text className="w-full text-bistro-muted text-sm mb-2">Pick what you meant</Text>
            {clarify.options.map((o) => (
              <Pressable
                key={o.itemId}
                className="px-4 py-2 mr-2 mb-2 rounded-full bg-bistro-primary"
                onPress={() => onClarifyOption(o.name)}
              >
                <Text className="text-bistro-bg font-medium">{o.name}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        <View className="flex-row items-center gap-2 pb-2">
          <Sparkles color={BistroTheme.accent} size={18} />
          <Text className="text-bistro-muted text-xs flex-1">
            Responses use on-device routing + your API; taps below apply validated cart edits.
          </Text>
        </View>

        <ChatInput busy={parseMutation.isPending} onSend={(t) => void send(t)} />
      </View>
    </KeyboardAvoidingView>
  );
}
