import { afterEach, describe, expect, it } from "vitest";
import type { AssistantRecommendBody } from "@virido/shared";
import { NearbyRestaurantsQuerySchema } from "@virido/shared";

import { recommendRestaurants } from "../src/services/assistant-recommend.service.js";
import {
  clearRestaurantCacheForTests,
  getNearbyRestaurants,
  normalizeGooglePlace,
  type GooglePlace,
} from "../src/services/restaurants.service.js";

const originalPlacesKey = process.env.GOOGLE_PLACES_API_KEY;

afterEach(() => {
  if (originalPlacesKey == null) {
    delete process.env.GOOGLE_PLACES_API_KEY;
  } else {
    process.env.GOOGLE_PLACES_API_KEY = originalPlacesKey;
  }
  clearRestaurantCacheForTests();
});

describe("restaurant discovery", () => {
  it("normalizes Google Places restaurants into the shared Restaurant shape", () => {
    const place: GooglePlace = {
      id: "places/green-bowl",
      displayName: { text: "Green Bowl" },
      formattedAddress: "10 Market St",
      types: ["restaurant", "health_food_restaurant", "vegetarian_restaurant", "point_of_interest"],
      location: { latitude: 41.8819, longitude: -87.6278 },
      rating: 4.8,
      userRatingCount: 421,
      photos: [{ name: "places/green-bowl/photos/photo-1" }],
      currentOpeningHours: { openNow: true },
      priceLevel: "PRICE_LEVEL_INEXPENSIVE",
    };

    const restaurant = normalizeGooglePlace(place, { lat: 41.88, lng: -87.63 });

    expect(restaurant).toMatchObject({
      id: "places/green-bowl",
      provider: "google_places",
      name: "Green Bowl",
      rating: 4.8,
      reviewCount: 421,
      address: "10 Market St",
      isOpen: true,
      priceLevel: 1,
      latitude: 41.8819,
      longitude: -87.6278,
    });
    expect(restaurant?.categories).toEqual(["Health Food", "Vegetarian"]);
    expect(restaurant?.distanceMiles).toBeGreaterThanOrEqual(0);
    expect(restaurant?.photoUrl).toContain("/api/restaurants/photo?name=");
  });

  it("rejects missing lat/lng before provider calls", () => {
    expect(NearbyRestaurantsQuerySchema.safeParse({}).success).toBe(false);
    expect(NearbyRestaurantsQuerySchema.safeParse({ lat: "41.88" }).success).toBe(false);
    expect(NearbyRestaurantsQuerySchema.safeParse({ lat: "91", lng: "-87.63" }).success).toBe(false);
  });

  it("falls back to mock restaurants when Google Places key is missing", async () => {
    delete process.env.GOOGLE_PLACES_API_KEY;
    clearRestaurantCacheForTests();

    const result = await getNearbyRestaurants({ lat: 41.88, lng: -87.63, radius: 3000 });

    expect(result.source).toBe("mock");
    expect(result.fallback).toBe(true);
    expect(result.restaurants.length).toBeGreaterThan(0);
    expect(result.restaurants.every((restaurant) => restaurant.provider === "mock")).toBe(true);
  });
});

describe("restaurant assistant recommendations", () => {
  it("only returns restaurants from the provided nearby restaurant list", () => {
    const body: AssistantRecommendBody = {
      message: "I want something cheap and nearby",
      location: { lat: 41.88, lng: -87.63 },
      restaurants: [
        {
          id: "provided-1",
          provider: "google_places",
          name: "Budget Bowl",
          rating: 4.3,
          categories: ["Healthy"],
          distanceMiles: 0.6,
          priceLevel: 1,
        },
        {
          id: "provided-2",
          provider: "google_places",
          name: "Fancy Table",
          rating: 4.9,
          categories: ["American"],
          distanceMiles: 2.8,
          priceLevel: 4,
        },
      ],
    };

    const response = recommendRestaurants(body);
    const allowed = new Set(body.restaurants.map((restaurant) => restaurant.id));

    expect(response.recommendations.length).toBeGreaterThan(0);
    expect(response.recommendations.every((rec) => allowed.has(rec.restaurantId))).toBe(true);
    expect(response.recommendations.some((rec) => rec.restaurantId === "made-up-restaurant")).toBe(false);
  });
});
