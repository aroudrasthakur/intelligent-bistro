import type { ReactNode } from "react";
import { router } from "expo-router";
import { ClipboardList, Heart, Home, User } from "lucide-react-native";
import { Alert, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BistroTheme, ViridoTheme } from "../../constants/theme";
import { hapticTap } from "../../lib/haptics";

export default function HomeBottomNav({ bottomLift = 0 }: { bottomLift?: number }) {
  const insets = useSafeAreaInsets();

  return (
    <View
      pointerEvents="box-none"
      className="absolute left-0 right-0 bg-bistro-card border-t border-bistro-line"
      style={{
        bottom: bottomLift,
        paddingBottom: Math.max(insets.bottom, 10),
        paddingTop: 10,
        shadowColor: "#000",
        shadowOpacity: 0.06,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: -4 },
        elevation: 8,
      }}
    >
      <View className="flex-row items-center justify-around px-2">
        <NavHit icon={<Home size={24} color={ViridoTheme.green} strokeWidth={2.4} />} label="Home" active />
        <NavHit
          icon={<ClipboardList size={24} color={BistroTheme.muted} strokeWidth={2.2} />}
          label="Orders"
          onPress={() => {
            hapticTap();
            Alert.alert("Orders", "Order history will appear here soon.");
          }}
        />
        <NavHit
          icon={<Heart size={24} color={BistroTheme.muted} strokeWidth={2.2} />}
          label="Saved"
          onPress={() => {
            hapticTap();
            Alert.alert("Saved", "Favorite restaurants are coming soon.");
          }}
        />
        <NavHit
          icon={<User size={24} color={BistroTheme.muted} strokeWidth={2.2} />}
          label="Profile"
          onPress={() => {
            hapticTap();
            router.push("/settings");
          }}
        />
      </View>
    </View>
  );
}

function NavHit({
  icon,
  label,
  active,
  onPress,
}: {
  icon: ReactNode;
  label: string;
  active?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={
        onPress ??
        (() => {
          hapticTap();
        })
      }
      className="items-center justify-center min-w-[64px] py-1"
    >
      {icon}
      <Text
        className="text-[11px] mt-1 font-semibold"
        style={{ color: active ? ViridoTheme.green : BistroTheme.muted }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
