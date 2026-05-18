import { Menu, ShoppingCart } from "lucide-react-native";
import { useState } from "react";
import {
  Modal,
  Pressable,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, usePathname } from "expo-router";

import { BistroTheme } from "../constants/theme";
import { useLogout } from "../features/auth/useAuth";
import { useAuthStore } from "../features/auth/auth.store";
import { useCartStore } from "../features/cart/cart.store";
import { shadowMenuPanel } from "../lib/crossPlatformShadow";
import { hapticTap } from "../lib/haptics";

export default function AppHeaderRight() {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const getItemCount = useCartStore((s) => s.getItemCount);
  const logout = useLogout();

  const [menuOpen, setMenuOpen] = useState(false);
  const count = getItemCount();
  const onCart = pathname === "/cart" || pathname.startsWith("/cart");
  const onHome = pathname === "/" || pathname === "/index";

  function openMenu() {
    hapticTap();
    setMenuOpen(true);
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  function goCart() {
    hapticTap();
    if (!onCart) router.push("/cart");
  }

  function goProfileSettings() {
    closeMenu();
    router.push("/settings");
  }

  function onLogout() {
    closeMenu();
    void logout.mutate();
  }

  /* Stack header sits under status bar; offset so the sheet clears the nav bar */
  const dropdownTop = insets.top + 52;

  return (
    <>
      <View className="flex-row items-center gap-1">
        {!onCart && !onHome ? (
          <Pressable
            onPress={goCart}
            hitSlop={10}
            className="p-2 relative"
            accessibilityRole="button"
            accessibilityLabel="Open cart"
          >
            <ShoppingCart color={BistroTheme.primary} size={22} strokeWidth={2} />
            {count > 0 ? (
              <View className="absolute top-1 right-0 min-w-[16px] h-4 px-1 rounded-full bg-bistro-accent items-center justify-center">
                <Text className="text-[10px] text-white font-bold">
                  {count > 99 ? "99+" : String(count)}
                </Text>
              </View>
            ) : null}
          </Pressable>
        ) : null}
        <Pressable
          onPress={openMenu}
          hitSlop={10}
          className="p-2"
          accessibilityRole="button"
          accessibilityLabel="Open menu"
        >
          <Menu color={BistroTheme.primary} size={22} strokeWidth={2} />
        </Pressable>
      </View>

      <Modal
        visible={menuOpen}
        transparent
        animationType="fade"
        onRequestClose={closeMenu}
      >
        <View className="flex-1">
          <Pressable
            className="absolute inset-0 bg-black/35"
            onPress={closeMenu}
            accessibilityRole="button"
            accessibilityLabel="Close menu"
          />
          <View
            className="absolute right-4 bg-bistro-card rounded-2xl border border-bistro-line overflow-hidden"
            style={[
              shadowMenuPanel,
              {
                top: dropdownTop,
                minWidth: 220,
                maxWidth: 280,
              },
            ]}
          >
            {user ? (
              <View className="px-4 pt-3 pb-2 border-b border-bistro-line">
                <Text className="text-bistro-primary font-semibold text-sm" numberOfLines={1}>
                  {user.name}
                </Text>
                <Text className="text-bistro-muted text-xs mt-0.5" numberOfLines={1}>
                  {user.email ?? user.phone ?? "Provider account"}
                </Text>
              </View>
            ) : null}

            <Pressable
              onPress={() => {
                hapticTap();
                goProfileSettings();
              }}
              className="px-4 py-3 active:bg-black/5"
            >
              <Text className="text-bistro-primary text-base">Profile & settings</Text>
            </Pressable>

            <Pressable
              onPress={onLogout}
              className="px-4 py-3 active:bg-black/5 border-t border-bistro-line"
            >
              <Text className="text-bistro-accent text-base font-medium">Log out</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}
