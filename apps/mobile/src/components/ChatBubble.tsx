import { Text, View } from "react-native";

export default function ChatBubble({ role, text }: { role: "user" | "assistant"; text: string }) {
  const isUser = role === "user";
  return (
    <View className={"mb-3 " + (isUser ? "items-end" : "items-start")}>
      <View
        className={
          isUser ? "rounded-3xl px-4 py-3 bg-bistro-primary max-w-[85%]" : "rounded-3xl px-4 py-3 bg-bistro-card border border-bistro-line max-w-[92%]"
        }
      >
        <Text className={isUser ? "text-bistro-bg" : "text-bistro-primary"}>{text}</Text>
      </View>
    </View>
  );
}
