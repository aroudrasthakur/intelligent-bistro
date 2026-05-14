import { Pressable, Text } from "react-native";
import { hapticTap } from "../lib/haptics";

export default function PrimaryButton({
  title,
  onPress,
  variant = "primary",
  disabled,
}: {
  title: string;
  onPress: () => void;
  variant?: "primary" | "ghost";
  disabled?: boolean;
}) {
  const cls =
    variant === "primary"
      ? "rounded-2xl bg-bistro-accent py-4 px-4"
      : "rounded-2xl border border-bistro-line bg-bistro-card py-4 px-4";
  const textCls = variant === "primary" ? "text-white text-center font-bold text-base" : "text-bistro-primary text-center font-semibold text-base";

  return (
    <Pressable
      disabled={disabled}
      onPress={() => {
        hapticTap();
        onPress();
      }}
      className={cls + (disabled ? " opacity-40" : "")}
    >
      <Text className={textCls}>{title}</Text>
    </Pressable>
  );
}
