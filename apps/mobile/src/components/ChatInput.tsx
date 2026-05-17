import { Send } from "lucide-react-native";
import { useCallback, useState } from "react";
import {
  type NativeSyntheticEvent,
  Platform,
  Pressable,
  Text,
  TextInput,
  type TextInputKeyPressEventData,
  View,
} from "react-native";

import { BistroTheme } from "../constants/theme";
import { hapticTap } from "../lib/haptics";

const MAX_CHARS = 2000;

export default function ChatInput({
  onSend,
  busy,
  placeholder,
}: {
  onSend: (text: string) => void | Promise<void>;
  busy?: boolean;
  placeholder?: string;
}) {
  const [text, setText] = useState("");
  const trimmed = text.trim();
  const length = text.length;
  const overLimit = length > MAX_CHARS;
  const disabled = busy || !trimmed || overLimit;
  const showCounter = length >= MAX_CHARS - 200;

  const submit = useCallback(() => {
    if (disabled) return;
    const value = trimmed.slice(0, MAX_CHARS);
    if (!value) return;
    hapticTap();
    setText("");
    void Promise.resolve(onSend(value));
  }, [disabled, onSend, trimmed]);

  /**
   * Web/keyboard: Enter submits, Shift+Enter inserts a newline. On native
   * (Android/iOS) Enter naturally inserts a newline because the input is
   * multiline; the user presses the Send button to submit.
   */
  const onKeyPress = useCallback(
    (e: NativeSyntheticEvent<TextInputKeyPressEventData>) => {
      if (Platform.OS !== "web") return;
      const native = e.nativeEvent as TextInputKeyPressEventData & {
        key?: string;
        shiftKey?: boolean;
      };
      if (native.key === "Enter" && !native.shiftKey) {
        e.preventDefault?.();
        submit();
      }
    },
    [submit],
  );

  return (
    <View>
      <View
        className={`flex-row items-end gap-2 ${overLimit ? "opacity-100" : ""}`}
        accessible
        accessibilityLabel="Message Virido"
      >
        <View
          className={
            "flex-1 rounded-2xl border bg-bistro-card px-3 py-2 " +
            (overLimit ? "border-bistro-tomato" : "border-bistro-line")
          }
        >
          <TextInput
            value={text}
            editable={!busy}
            onChangeText={setText}
            onKeyPress={onKeyPress}
            placeholder={placeholder ?? "Ask Virido..."}
            placeholderTextColor={BistroTheme.muted}
            className="text-bistro-primary min-h-[40px] max-h-[140px]"
            multiline
            blurOnSubmit={false}
            textAlignVertical="top"
            accessibilityLabel="Message input"
            returnKeyType="default"
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled }}
          accessibilityLabel={busy ? "Sending message" : "Send message"}
          disabled={disabled}
          onPress={submit}
          className={`rounded-2xl p-3 ${disabled ? "bg-bistro-muted/40" : "bg-bistro-accent"}`}
        >
          <Send color="#fff" size={22} />
        </Pressable>
      </View>

      {showCounter ? (
        <Text
          className={`text-[10px] mt-1 self-end ${overLimit ? "text-bistro-tomato" : "text-bistro-muted"}`}
        >
          {length} / {MAX_CHARS}
        </Text>
      ) : null}
    </View>
  );
}
