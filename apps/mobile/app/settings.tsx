import { useMutation } from "@tanstack/react-query";
import type { AuthUser } from "@virido/shared";
import { useEffect, useMemo, useState } from "react";
import { Alert, ScrollView, Text, TextInput, View } from "react-native";

import PrimaryButton from "../src/components/PrimaryButton";
import SectionHeader from "../src/components/SectionHeader";
import { useLogout } from "../src/features/auth/useAuth";
import { useAuthStore } from "../src/features/auth/auth.store";
import { fetchJson } from "../src/lib/api";
import { iosRubberBandVerticalScrollProps } from "../src/lib/iosRubberBandScroll";

export default function SettingsScreen() {
  const user = useAuthStore((s) => s.user);
  const applyProfileAccess = useAuthStore((s) => s.applyProfileAccess);
  const logout = useLogout();

  const [address, setAddress] = useState("");
  const [instructions, setInstructions] = useState("");

  useEffect(() => {
    setAddress(user?.deliveryAddress ?? "");
    setInstructions(user?.deliveryInstructions ?? "");
  }, [user?.deliveryAddress, user?.deliveryInstructions, user?.id]);

  const dirty = useMemo(() => {
    if (!user) return false;
    const a = address.trim();
    const i = instructions.trim();
    const ua = (user.deliveryAddress ?? "").trim();
    const ui = (user.deliveryInstructions ?? "").trim();
    return a !== ua || i !== ui;
  }, [address, instructions, user]);

  const saveProfile = useMutation({
    mutationFn: async () => {
      const body = {
        deliveryAddress: address.trim() ? address.trim().slice(0, 600) : null,
        deliveryInstructions: instructions.trim() ? instructions.trim().slice(0, 600) : null,
      };
      return fetchJson<{ accessToken: string; user: AuthUser }>("/api/auth/profile", {
        method: "PATCH",
        body: JSON.stringify(body),
      });
    },
    onSuccess: (data) => {
      applyProfileAccess(data.accessToken, data.user);
      Alert.alert("Saved", "Delivery details updated.");
    },
    onError: (e: unknown) => {
      const msg = e instanceof Error ? e.message : "Could not save profile.";
      Alert.alert("Save failed", msg);
    },
  });

  return (
    <ScrollView
      className="flex-1 px-5 pt-2 pb-10"
      {...iosRubberBandVerticalScrollProps}
      keyboardShouldPersistTaps="handled"
    >
      <SectionHeader title="Profile" subtitle="Signed-in guest details." />

      <View className="rounded-2xl bg-bistro-card border border-bistro-line p-4 mb-6">
        {user ? (
          <>
            <Text className="text-bistro-muted text-xs uppercase tracking-wide mb-1">Name</Text>
            <Text className="text-bistro-primary font-semibold text-lg mb-3">{user.name}</Text>
            <Text className="text-bistro-muted text-xs uppercase tracking-wide mb-1">Contact</Text>
            <Text className="text-bistro-primary mb-3">{user.email ?? user.phone ?? "Provider account"}</Text>
            <Text className="text-bistro-muted text-xs uppercase tracking-wide mb-1">Role</Text>
            <Text className="text-bistro-primary">{user.role}</Text>
          </>
        ) : (
          <Text className="text-bistro-muted">No profile loaded.</Text>
        )}
      </View>

      <SectionHeader
        title="Delivery"
        subtitle="Street address and drop-off notes riders use for handoff."
      />

      <View className="rounded-2xl bg-bistro-card border border-bistro-line p-4 mb-8 gap-3">
        <View>
          <Text className="text-bistro-muted text-xs uppercase tracking-wide mb-2">
            Delivery address
          </Text>
          <TextInput
            value={address}
            onChangeText={setAddress}
            placeholder="Street, unit, city"
            placeholderTextColor="#888"
            multiline
            className="rounded-xl border border-bistro-line bg-bistro-bg text-bistro-primary px-3 py-3 min-h-[88px]"
            editable={Boolean(user)}
          />
        </View>
        <View>
          <Text className="text-bistro-muted text-xs uppercase tracking-wide mb-2">
            Instructions (gate codes, lobby, etc.)
          </Text>
          <TextInput
            value={instructions}
            onChangeText={setInstructions}
            placeholder="Leave at door, buzzer 0421…"
            placeholderTextColor="#888"
            multiline
            textAlignVertical="top"
            className="rounded-xl border border-bistro-line bg-bistro-bg text-bistro-primary px-3 py-3 min-h-[120px]"
            editable={Boolean(user)}
          />
        </View>

        <PrimaryButton
          title={saveProfile.isPending ? "Saving…" : "Save delivery details"}
          onPress={() => void saveProfile.mutate()}
          disabled={!user || !dirty || saveProfile.isPending}
        />
      </View>

      <PrimaryButton
        title={logout.isPending ? "Signing out…" : "Log out"}
        onPress={() => void logout.mutate()}
        disabled={logout.isPending}
      />
      <Text className="text-bistro-muted text-xs mt-4 text-center">
        You will return to the sign-in screen.
      </Text>

      <View className="h-8" />
    </ScrollView>
  );
}
