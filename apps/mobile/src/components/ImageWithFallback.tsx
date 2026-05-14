import { Image } from "expo-image";
import { memo, useState } from "react";
import { View } from "react-native";

type Props = { uri?: string | null; gradient?: string };

const FALLBACK_BG: Record<string, string> = {
  tomato: "#FDBA74",
  amber: "#FBBF77",
  sage: "#CFE3C9",
  espresso: "#3B2F2F",
  cream: "#FFF7ED",
  berry: "#F9A8D4",
};

export default memo(function ImageWithFallback({ uri, gradient = "amber" }: Props) {
  const [bad, setBad] = useState(false);
  const bg = FALLBACK_BG[gradient] ?? FALLBACK_BG.amber ?? "#E8E0DA";

  if (!uri || bad)
    return <View style={{ flex: 1, backgroundColor: bg }} />;

  return (
    <Image
      source={{ uri }}
      style={{ flex: 1 }}
      transition={240}
      onError={() => setBad(true)}
      contentFit="cover"
    />
  );
});
