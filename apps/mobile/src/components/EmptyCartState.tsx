import { Text, View } from "react-native";

import PrimaryButton from "./PrimaryButton";

type Props =
  | { variant?: "cart"; browseLabel?: string; onBrowse?: () => void }
  | {
      variant: "menu";
      title: string;
      subtitle: string;
      browseLabel?: string;
      onBrowse?: () => void;
    };

export default function EmptyCartState(props: Props) {
  const isMenu = props.variant === "menu";
  const browseLabel = props.browseLabel ?? (isMenu ? "Show all categories" : "Browse menu");

  const title = isMenu ? props.title : "Your cart is empty";
  const subtitle = isMenu
    ? props.subtitle
    : "Add something delicious from the menu — or ask the AI assistant to build an order for you.";

  const onBrowse = props.onBrowse;

  return (
    <View className="items-center justify-center py-16 px-8">
      <Text className="text-bistro-primary text-2xl font-bold mb-2 text-center">{title}</Text>
      <Text className="text-bistro-muted text-center mb-6">{subtitle}</Text>
      {typeof onBrowse === "function" ? (
        <View className="w-full">
          <PrimaryButton title={browseLabel} onPress={() => onBrowse()} variant="ghost" />
        </View>
      ) : null}
    </View>
  );
}
