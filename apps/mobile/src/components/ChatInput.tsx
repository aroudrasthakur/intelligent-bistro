import { Send } from "lucide-react-native";
import { useState } from "react";
import { Pressable, TextInput, View } from "react-native";

import { hapticTap } from "../lib/haptics";

export default function ChatInput({
  onSend,
  busy,
}: {
  onSend: (text: string) => void | Promise<void>;
  busy?: boolean;
}) {
  const [text, setText] = useState("");

  return (
    <View className="flex-row items-end gap-2">
      <View className="flex-1 rounded-2xl border border-bistro-line bg-bistro-card px-3 py-2">
        <TextInput
          value={text}
          editable={!busy}
          onChangeText={setText}
          placeholder="Ask The Bistro..."
          placeholderTextColor="#7A6A60"
          className="text-bistro-primary min-h-[40px]"
          multiline
        />
      </View>
      <Pressable
        disabled={busy || !text.trim()}
        onPress={() => {
          const t = text.trim();
          if (!t) return;
          hapticTap();
          setText("");
          void Promise.resolve(onSend(t));
        }}
        className="rounded-2xl bg-bistro-accent p-3"
      >
        <Send color="#fff" size={22} />
      </Pressable>
    </View>
  );
}
