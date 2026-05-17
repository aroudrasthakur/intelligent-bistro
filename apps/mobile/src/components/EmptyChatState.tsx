import { Sparkles } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { ASSISTANT_STARTER_PROMPTS, BistroTheme } from "../constants/theme";

export default function EmptyChatState({
  onPickPrompt,
}: {
  onPickPrompt: (text: string) => void;
}) {
  return (
    <View className="flex-1 items-center justify-center px-6">
      <View className="rounded-full bg-bistro-card border border-bistro-line p-4 mb-3">
        <Sparkles color={BistroTheme.accent} size={26} />
      </View>
      <Text className="text-bistro-primary text-lg font-semibold mb-1">Ask Virido anything</Text>
      <Text className="text-bistro-muted text-sm text-center mb-5">
        Build a cart, ask about timing, or update delivery details. Each chat keeps its own
        transcript.
      </Text>
      <View className="w-full max-w-md gap-2">
        {ASSISTANT_STARTER_PROMPTS.map((prompt) => (
          <Pressable
            key={prompt}
            accessibilityRole="button"
            accessibilityLabel={`Use starter prompt: ${prompt}`}
            onPress={() => onPickPrompt(prompt)}
            className="rounded-xl border border-bistro-line bg-bistro-card px-3 py-3"
          >
            <Text className="text-bistro-primary text-sm">{prompt}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
