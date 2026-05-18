import { useQuery } from "@tanstack/react-query";
import * as Location from "expo-location";
import { Platform } from "react-native";
import type { NearbyRestaurantsResponse, Restaurant } from "@virido/shared";

import { fetchJson, getApiBaseUrl } from "../../lib/api";

type LocationState =
  | { status: "loading" }
  | { status: "granted"; lat: number; lng: number }
  | { status: "denied"; message: string }
  | { status: "error"; message: string };

async function browserLocation(): Promise<LocationState> {
  if (typeof navigator === "undefined" || !navigator.geolocation) {
    return { status: "error", message: "Location is not available on this device." };
  }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          status: "granted",
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        }),
      (err) =>
        resolve({
          status: err.code === err.PERMISSION_DENIED ? "denied" : "error",
          message:
            err.code === err.PERMISSION_DENIED
              ? "Enable location to find restaurants near you."
              : err.message || "Could not read your location.",
        }),
      { enableHighAccuracy: false, timeout: 12_000, maximumAge: 5 * 60 * 1000 },
    );
  });
}

async function requestLocation(): Promise<LocationState> {
  if (Platform.OS === "web") return browserLocation();

  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== "granted") {
    return { status: "denied", message: "Enable location to find restaurants near you." };
  }

  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy?.Balanced,
  });
  return {
    status: "granted",
    lat: position.coords.latitude,
    lng: position.coords.longitude,
  };
}

function absolutizePhotoUrls(restaurants: Restaurant[]): Restaurant[] {
  const base = getApiBaseUrl();
  return restaurants.map((r) => ({
    ...r,
    photoUrl: r.photoUrl?.startsWith("/") ? `${base}${r.photoUrl}` : r.photoUrl,
  }));
}

export function useNearbyRestaurants(search: string, radius = 3_000) {
  const location = useQuery({
    queryKey: ["device-location"],
    queryFn: requestLocation,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const nearby = useQuery({
    queryKey: [
      "restaurants-nearby",
      location.data?.status === "granted" ? location.data.lat.toFixed(4) : null,
      location.data?.status === "granted" ? location.data.lng.toFixed(4) : null,
      radius,
      search.trim().toLowerCase(),
    ],
    enabled: location.data?.status === "granted",
    queryFn: async () => {
      if (location.data?.status !== "granted") throw new Error("Location is not available.");
      const params = new URLSearchParams({
        lat: String(location.data.lat),
        lng: String(location.data.lng),
        radius: String(radius),
      });
      const q = search.trim();
      if (q) params.set("query", q);
      const data = await fetchJson<NearbyRestaurantsResponse>(`/api/restaurants/nearby?${params.toString()}`);
      return { ...data, restaurants: absolutizePhotoUrls(data.restaurants) };
    },
    retry: 1,
  });

  return {
    location,
    nearby,
    refresh: async () => {
      const nextLocation = await location.refetch();
      if (nextLocation.data?.status === "granted" || location.data?.status === "granted") {
        await nearby.refetch();
      }
    },
  };
}
