import { router } from "expo-router";
import {
  Bell,
  ChevronDown,
  MapPin,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react-native";
import { useMemo, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import EmptyCartState from "../src/components/EmptyCartState";
import ErrorState from "../src/components/ErrorState";
import { LoadingSkeletonCard } from "../src/components/LoadingSkeleton";
import HomeBottomNav from "../src/components/home/HomeBottomNav";
import HomeFloatingAiChat from "../src/components/home/HomeFloatingAiChat";
import RestaurantPreviewCard from "../src/components/home/RestaurantPreviewCard";
import { BistroTheme, ViridoTheme } from "../src/constants/theme";
import { useAuthStore } from "../src/features/auth/auth.store";
import { useCartStore } from "../src/features/cart/cart.store";
import {
  HOME_CUISINE_CHIPS,
  previewFromRestaurant,
} from "../src/features/home/mockRestaurants";
import { useNearbyRestaurants } from "../src/features/restaurants/useNearbyRestaurants";
import {
  iosRubberBandHorizontalScrollProps,
  iosRubberBandVerticalScrollProps,
} from "../src/lib/iosRubberBandScroll";

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const resetForDemo = useCartStore((s) => s.resetForDemo);
  const cartCount = useCartStore((s) => s.getItemCount());
  const draftCount = useCartStore((s) => s.drafts.length);
  const hasCartBar = cartCount > 0 || draftCount > 0;

  const [cuisine, setCuisine] = useState<string>("all");
  const [search, setSearch] = useState("");
  const discovery = useNearbyRestaurants(search);

  const restaurantPreviews = useMemo(
    () => (discovery.nearby.data?.restaurants ?? []).map(previewFromRestaurant),
    [discovery.nearby.data?.restaurants],
  );

  const filteredRestaurants = useMemo(() => {
    let list = restaurantPreviews;
    if (cuisine !== "all") {
      list = list.filter((r) => r.cuisineTags.includes(cuisine));
    }
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.cuisines.toLowerCase().includes(q),
      );
    }
    return list;
  }, [cuisine, restaurantPreviews, search]);

  if (discovery.location.isLoading || (discovery.location.data?.status === "granted" && discovery.nearby.isLoading)) {
    return (
      <View className="flex-1 px-5 pt-4 bg-bistro-bg">
        {[1, 2, 3, 4].map((i) => (
          <LoadingSkeletonCard key={i} />
        ))}
      </View>
    );
  }

  if (discovery.location.data?.status === "denied") {
    return (
      <View className="flex-1 p-5 bg-bistro-bg justify-center">
        <EmptyCartState
          variant="menu"
          title="Enable location to find restaurants near you"
          subtitle="Virido uses your location to discover real nearby restaurants. You can retry after enabling location permission."
          browseLabel="Retry location"
          onBrowse={() => void discovery.refresh()}
        />
      </View>
    );
  }

  if (discovery.location.data?.status === "error" || discovery.nearby.isError) {
    const detail =
      discovery.location.data?.status === "error"
        ? discovery.location.data.message
        : discovery.nearby.error instanceof Error
          ? discovery.nearby.error.message
          : "Could not load nearby restaurants. Is the API running on port 4000?";
    return (
      <View className="flex-1 p-5 bg-bistro-bg">
        <ErrorState message={detail} onRetry={() => void discovery.refresh()} />
      </View>
    );
  }

  const bottomNavLift = hasCartBar ? 82 : 0;
  const fabBottomOffset = bottomNavLift + 118 + Math.max(insets.bottom, 10);
  const bottomPad = 220 + Math.max(insets.bottom, 8) + bottomNavLift;

  return (
    <View className="flex-1 bg-bistro-bg">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: Math.max(insets.top, 12),
          paddingBottom: bottomPad,
        }}
        {...iosRubberBandVerticalScrollProps}
        refreshControl={
          <RefreshControl
            refreshing={discovery.location.isFetching || discovery.nearby.isRefetching}
            onRefresh={() => void discovery.refresh()}
          />
        }
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-start justify-between mb-4">
          <View className="flex-row items-center gap-2 flex-1">
            <MapPin size={22} color={ViridoTheme.green} strokeWidth={2.4} />
            <View>
              <Text className="text-bistro-muted text-xs font-medium">
                Deliver to
              </Text>
              <Pressable className="flex-row items-center gap-1">
                <Text className="text-bistro-primary font-bold text-base">
                  Home
                </Text>
                <ChevronDown size={18} color={BistroTheme.muted} strokeWidth={2.2} />
              </Pressable>
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Notifications"
            hitSlop={10}
            className="relative p-2"
          >
            <Bell size={24} color={BistroTheme.primary} strokeWidth={2} />
            <View
              className="absolute top-2 right-2 w-2 h-2 rounded-full"
              style={{ backgroundColor: ViridoTheme.green }}
            />
          </Pressable>
        </View>

        <Pressable onLongPress={() => void resetForDemo()} delayLongPress={800}>
          <View
            className="flex-row items-center bg-bistro-card rounded-full border px-4 py-3.5 mb-5"
            style={{ borderColor: BistroTheme.line }}
          >
            <Sparkles size={22} color={ViridoTheme.green} strokeWidth={2.2} />
            <TextInput
              className="flex-1 ml-3 text-bistro-primary text-[15px] py-0"
              placeholder="Ask AI or search for restaurants or cuisines..."
              placeholderTextColor={BistroTheme.muted}
              value={search}
              onChangeText={setSearch}
              returnKeyType="search"
            />
            <SlidersHorizontal
              size={22}
              color={ViridoTheme.green}
              strokeWidth={2.2}
            />
          </View>
        </Pressable>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mb-5 -mx-1"
          contentContainerStyle={{ paddingHorizontal: 4, gap: 12 }}
          {...iosRubberBandHorizontalScrollProps}
        >
          {HOME_CUISINE_CHIPS.map((c) => {
            const active = cuisine === c.id;
            return (
              <Pressable
                key={c.id}
                onPress={() => setCuisine(c.id)}
                className="items-center w-[76px]"
              >
                <View
                  className="w-[68px] h-[68px] rounded-full items-center justify-center mb-2 border-2"
                  style={{
                    backgroundColor: active ? ViridoTheme.green : ViridoTheme.white,
                    borderColor: active ? ViridoTheme.green : BistroTheme.line,
                  }}
                >
                  <Text
                    className="text-2xl"
                    style={{ opacity: active ? 1 : 0.95 }}
                  >
                    {c.emoji}
                  </Text>
                </View>
                <Text
                  className="text-xs font-semibold text-center"
                  numberOfLines={1}
                  style={{ color: active ? ViridoTheme.green : BistroTheme.muted }}
                >
                  {c.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View
          className="rounded-3xl p-5 mb-6 overflow-hidden"
          style={{
            backgroundColor: ViridoTheme.greenSoft,
          }}
        >
          <View className="flex-row flex-wrap items-center gap-2 mb-2">
            <Sparkles size={16} color={ViridoTheme.greenDeep} strokeWidth={2.4} />
            <Text
              className="text-xs font-bold uppercase tracking-wide"
              style={{ color: ViridoTheme.greenDeep }}
            >
              Powered by Agentic AI
            </Text>
          </View>
          <Text className="text-bistro-primary text-xl font-extrabold leading-7 mb-2">
            AI makes it <Text style={{ color: ViridoTheme.green }}>personal</Text>.
            {"\n"}
            You enjoy the <Text style={{ color: ViridoTheme.green }}>best</Text>.
          </Text>
          <Text className="text-bistro-muted text-sm leading-5 mb-4">
            Recommendations adapt to your tastes, reorder patterns, and mood -
            so every delivery feels tailored.
          </Text>
          <Pressable
            onPress={() => router.push("/assistant")}
            className="self-start flex-row items-center gap-2 px-5 py-2.5 rounded-full"
            style={{ backgroundColor: ViridoTheme.green }}
          >
            <Sparkles size={18} color="#fff" strokeWidth={2.4} />
            <Text className="text-white font-bold text-sm">Chat with AI</Text>
          </Pressable>
        </View>

        <View className="flex-row items-end justify-between mb-3">
          <View>
            <Text className="text-bistro-primary text-xl font-extrabold">
              Popular Near You
            </Text>
            {discovery.nearby.data?.fallback ? (
              <Text className="text-bistro-muted text-xs mt-1">
                Showing curated fallback restaurants.
              </Text>
            ) : null}
          </View>
          <Text className="text-xs font-semibold" style={{ color: ViridoTheme.green }}>
            {discovery.nearby.data?.source === "google_places" ? "Live" : "Demo"}
          </Text>
        </View>

        {filteredRestaurants.length ? (
          filteredRestaurants.map((r) => (
            <RestaurantPreviewCard
              key={r.id}
              restaurant={r}
              onPress={() =>
                router.push({
                  pathname: "/restaurant/[id]",
                  params: {
                    id: r.id,
                    name: r.name,
                    cuisines: r.cuisines,
                    rating: String(r.rating),
                    eta: `${r.etaMin}-${r.etaMax}`,
                    fee: r.feeLabel,
                  },
                })
              }
            />
          ))
        ) : (
          <EmptyCartState
            variant="menu"
            title="No restaurants match"
            subtitle="Try another cuisine filter or clear your search."
            browseLabel="Clear filters"
            onBrowse={() => {
              setSearch("");
              setCuisine("all");
            }}
          />
        )}

        {user ? (
          <Text className="text-center text-bistro-muted text-xs mt-2">
            Signed in as {user.email ?? user.phone ?? "provider account"}
          </Text>
        ) : null}
      </ScrollView>

      <HomeBottomNav bottomLift={bottomNavLift} />
      <HomeFloatingAiChat bottomOffset={fabBottomOffset} />
    </View>
  );
}
