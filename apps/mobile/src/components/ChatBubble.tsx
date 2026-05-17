import * as Clipboard from "expo-clipboard";
import { Copy, RotateCcw, Sparkles, User } from "lucide-react-native";
import { useMemo, useState } from "react";
import { Linking, Pressable, Text, View } from "react-native";

import { BistroTheme } from "../constants/theme";
import { hapticTap } from "../lib/haptics";
import type {
  AssistantChatTurn,
  AssistantTurnRole,
} from "../features/assistant/assistantSessions.store";
import TypingIndicator from "./TypingIndicator";

type Props = {
  turn: AssistantChatTurn;
  onRetry?: (turnId: string) => void;
};

function formatTime(ts: number): string {
  try {
    return new Date(ts).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  } catch {
    return "";
  }
}

/**
 * Splits message text into inline runs and fenced code blocks. Inline runs may
 * contain `inline code` and http(s) URLs which are rendered as tappable links.
 */
type Block =
  | { kind: "code"; lang?: string; text: string }
  | { kind: "text"; text: string };

function parseBlocks(input: string): Block[] {
  if (!input) return [{ kind: "text", text: "" }];
  const blocks: Block[] = [];
  const fence = /```([a-zA-Z0-9_+-]*)\n([\s\S]*?)```/g;
  let cursor = 0;
  let m: RegExpExecArray | null;

  while ((m = fence.exec(input)) !== null) {
    if (m.index > cursor) blocks.push({ kind: "text", text: input.slice(cursor, m.index) });
    blocks.push({ kind: "code", lang: m[1] || undefined, text: (m[2] ?? "").replace(/\n$/, "") });
    cursor = m.index + m[0].length;
  }
  if (cursor < input.length) blocks.push({ kind: "text", text: input.slice(cursor) });
  return blocks.length ? blocks : [{ kind: "text", text: input }];
}

type Inline = { kind: "text" | "code" | "link"; text: string; href?: string };

function parseInline(input: string): Inline[] {
  if (!input) return [];
  const parts: Inline[] = [];
  const re =
    /(`[^`\n]+`)|((?:https?:\/\/)[^\s)]+)/g;
  let cursor = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(input)) !== null) {
    if (m.index > cursor) parts.push({ kind: "text", text: input.slice(cursor, m.index) });
    const token = m[0];
    if (token.startsWith("`")) {
      parts.push({ kind: "code", text: token.slice(1, -1) });
    } else {
      parts.push({ kind: "link", text: token, href: token });
    }
    cursor = m.index + token.length;
  }
  if (cursor < input.length) parts.push({ kind: "text", text: input.slice(cursor) });
  return parts;
}

function MessageBody({
  text,
  emphasis,
}: {
  text: string;
  emphasis: "user" | "assistant";
}) {
  const blocks = useMemo(() => parseBlocks(text), [text]);
  const baseColor = emphasis === "user" ? "text-bistro-bg" : "text-bistro-primary";

  return (
    <View>
      {blocks.map((b, i) => {
        if (b.kind === "code") {
          return (
            <View
              key={i}
              className="rounded-lg bg-black/5 border border-bistro-line my-1 px-2 py-1.5"
            >
              {b.lang ? (
                <Text className="text-bistro-muted text-[10px] uppercase tracking-wider mb-1">
                  {b.lang}
                </Text>
              ) : null}
              <Text
                selectable
                className="text-bistro-primary text-[12.5px]"
                style={{ fontFamily: "Courier" }}
              >
                {b.text}
              </Text>
            </View>
          );
        }

        const inline = parseInline(b.text);
        return (
          <Text key={i} selectable className={`${baseColor} leading-[20px]`}>
            {inline.length === 0
              ? b.text
              : inline.map((part, j) => {
                  if (part.kind === "code") {
                    return (
                      <Text
                        key={j}
                        style={{ fontFamily: "Courier" }}
                        className="bg-black/5 px-1 rounded text-[12.5px]"
                      >
                        {part.text}
                      </Text>
                    );
                  }
                  if (part.kind === "link" && part.href) {
                    return (
                      <Text
                        key={j}
                        className="underline"
                        onPress={() => void Linking.openURL(part.href!).catch(() => {})}
                      >
                        {part.text}
                      </Text>
                    );
                  }
                  return <Text key={j}>{part.text}</Text>;
                })}
          </Text>
        );
      })}
    </View>
  );
}

function RoleAvatar({ role }: { role: AssistantTurnRole }) {
  if (role === "user") {
    return (
      <View className="w-7 h-7 rounded-full bg-bistro-primary items-center justify-center">
        <User color={BistroTheme.bg} size={14} />
      </View>
    );
  }
  return (
    <View className="w-7 h-7 rounded-full bg-bistro-card border border-bistro-line items-center justify-center">
      <Sparkles color={BistroTheme.accent} size={14} />
    </View>
  );
}

export default function ChatBubble({ turn, onRetry }: Props) {
  const isUser = turn.role === "user";
  const [showMeta, setShowMeta] = useState(false);
  const [copied, setCopied] = useState(false);

  const isError = turn.status === "error";
  const isSending = turn.status === "sending";

  const onCopy = async () => {
    try {
      await Clipboard.setStringAsync(turn.text || "");
      setCopied(true);
      hapticTap();
      setTimeout(() => setCopied(false), 1200);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <View className={`mb-3 flex-row ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser ? <View className="mr-2">{<RoleAvatar role="assistant" />}</View> : null}

      <View className={`flex-1 ${isUser ? "items-end" : "items-start"}`}>
        <Pressable
          accessibilityRole="text"
          accessibilityLabel={`${isUser ? "You" : "Virido"} said: ${turn.text || (isSending ? "typing" : "")}`}
          onLongPress={() => setShowMeta((v) => !v)}
          className={
            "rounded-3xl px-4 py-3 " +
            (isUser
              ? "bg-bistro-primary max-w-[85%]"
              : isError
                ? "bg-bistro-tomato/10 border border-bistro-tomato/40 max-w-[92%]"
                : "bg-bistro-card border border-bistro-line max-w-[92%]")
          }
        >
          {isSending && !turn.text ? (
            <TypingIndicator />
          ) : (
            <MessageBody text={turn.text} emphasis={isUser ? "user" : "assistant"} />
          )}

          {isError && turn.errorMessage ? (
            <Text className="text-bistro-tomato text-xs mt-1">{turn.errorMessage}</Text>
          ) : null}
        </Pressable>

        <View className="flex-row items-center mt-1 px-1">
          {showMeta && turn.createdAt ? (
            <Text className="text-bistro-muted text-[10px] mr-2">{formatTime(turn.createdAt)}</Text>
          ) : null}

          {!isUser && !isSending && turn.text ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={copied ? "Copied" : "Copy assistant message"}
              onPress={onCopy}
              hitSlop={8}
              className="flex-row items-center mr-3"
            >
              <Copy color={BistroTheme.muted} size={12} />
              <Text className="text-bistro-muted text-[10px] ml-1">
                {copied ? "Copied" : "Copy"}
              </Text>
            </Pressable>
          ) : null}

          {isError && onRetry ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Retry assistant response"
              onPress={() => onRetry(turn.id)}
              hitSlop={8}
              className="flex-row items-center"
            >
              <RotateCcw color={BistroTheme.accent} size={12} />
              <Text className="text-bistro-accent text-[10px] ml-1 font-semibold">Retry</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {isUser ? <View className="ml-2">{<RoleAvatar role="user" />}</View> : null}
    </View>
  );
}
