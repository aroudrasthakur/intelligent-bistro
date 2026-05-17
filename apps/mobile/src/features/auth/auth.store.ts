import AsyncStorage from "@react-native-async-storage/async-storage";
import type { AuthUser } from "@virido/shared";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

const AUTH_PERSIST_KEY = "ib.auth.v1";

export type DeliverySnapshot = Pick<AuthUser, "deliveryAddress" | "deliveryInstructions">;

export type AuthStore = {
  accessToken: string | null;
  refreshToken: string | null;
  user: AuthUser | null;
  isAuthenticated: boolean;
  isHydrated: boolean;
  setTokens: (accessToken: string, refreshToken: string, user: AuthUser) => void;
  applyProfileAccess: (accessToken: string, user: AuthUser) => void;
  mergeDeliverySnapshot: (snapshot: Partial<DeliverySnapshot>) => void;
  clearAuth: () => void;
  setHydrated: () => void;
};

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      isAuthenticated: false,
      isHydrated: false,

      setTokens(accessToken, refreshToken, user) {
        set({ accessToken, refreshToken, user, isAuthenticated: true });
      },

      applyProfileAccess(accessToken, user) {
        set({ accessToken, user });
      },

      mergeDeliverySnapshot(snapshot) {
        set((s) => {
          if (!s.user) return s;
          return {
            user: {
              ...s.user,
              ...(snapshot.deliveryAddress !== undefined
                ? { deliveryAddress: snapshot.deliveryAddress }
                : {}),
              ...(snapshot.deliveryInstructions !== undefined
                ? { deliveryInstructions: snapshot.deliveryInstructions }
                : {}),
            },
          };
        });
      },

      clearAuth() {
        set({ accessToken: null, refreshToken: null, user: null, isAuthenticated: false });
      },

      setHydrated() {
        set({ isHydrated: true });
      },
    }),
    {
      name: AUTH_PERSIST_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({
        accessToken: s.accessToken,
        refreshToken: s.refreshToken,
        user: s.user,
        isAuthenticated: s.isAuthenticated,
      }),
    },
  ),
);

/**
 * Use zustand persist's official lifecycle to flip `isHydrated`. This avoids
 * accidentally reading `setHydrated` from the deserialized JSON (which has no
 * actions) and works identically on native (AsyncStorage) and web (localStorage).
 *
 * If hydration already finished by the time this runs (synchronous web storage),
 * flip immediately — otherwise wait for the lifecycle event.
 */
if (useAuthStore.persist.hasHydrated()) {
  useAuthStore.getState().setHydrated();
} else {
  useAuthStore.persist.onFinishHydration(() => {
    useAuthStore.getState().setHydrated();
  });
}
