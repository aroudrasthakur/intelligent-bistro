import type { NearbyRestaurantsQuery, NearbyRestaurantsResponse, Restaurant } from "@virido/shared";

const GOOGLE_NEARBY_URL = "https://places.googleapis.com/v1/places:searchNearby";
const GOOGLE_TEXT_SEARCH_URL = "https://places.googleapis.com/v1/places:searchText";
const GOOGLE_FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.types",
  "places.location",
  "places.rating",
  "places.userRatingCount",
  "places.photos",
  "places.currentOpeningHours",
  "places.priceLevel",
].join(",");

const CACHE_TTL_MS = 5 * 60 * 1000;
const METERS_PER_MILE = 1609.344;

export type GooglePlace = {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  types?: string[];
  location?: { latitude?: number; longitude?: number };
  rating?: number;
  userRatingCount?: number;
  photos?: Array<{ name?: string }>;
  currentOpeningHours?: { openNow?: boolean };
  priceLevel?: string | number;
};

type CacheEntry = {
  expiresAt: number;
  value: NearbyRestaurantsResponse;
};

const nearbyCache = new Map<string, CacheEntry>();

export function clearRestaurantCacheForTests(): void {
  nearbyCache.clear();
}

function titleCase(value: string): string {
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

function categoryFromType(type: string): string | null {
  if (["restaurant", "food", "point_of_interest", "establishment"].includes(type)) return null;
  return titleCase(type.replace(/_restaurant$/, ""));
}

function priceLevelToNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return Math.max(0, Math.min(4, Math.round(value)));
  if (typeof value !== "string") return undefined;
  const map: Record<string, number> = {
    PRICE_LEVEL_FREE: 0,
    PRICE_LEVEL_INEXPENSIVE: 1,
    PRICE_LEVEL_MODERATE: 2,
    PRICE_LEVEL_EXPENSIVE: 3,
    PRICE_LEVEL_VERY_EXPENSIVE: 4,
  };
  return map[value];
}

export function distanceMiles(from: { lat: number; lng: number }, to: { lat: number; lng: number }): number {
  const r = 6371_000;
  const phi1 = (from.lat * Math.PI) / 180;
  const phi2 = (to.lat * Math.PI) / 180;
  const dPhi = ((to.lat - from.lat) * Math.PI) / 180;
  const dLambda = ((to.lng - from.lng) * Math.PI) / 180;
  const a =
    Math.sin(dPhi / 2) * Math.sin(dPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLambda / 2) * Math.sin(dLambda / 2);
  const meters = 2 * r * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round((meters / METERS_PER_MILE) * 10) / 10;
}

function buildPhotoUrl(photoName: string | undefined): string | undefined {
  if (!photoName) return undefined;
  return `/api/restaurants/photo?name=${encodeURIComponent(photoName)}`;
}

export function normalizeGooglePlace(place: GooglePlace, origin: { lat: number; lng: number }): Restaurant | null {
  const id = place.id?.trim();
  const name = place.displayName?.text?.trim();
  if (!id || !name) return null;

  const lat = place.location?.latitude;
  const lng = place.location?.longitude;
  const hasLocation = typeof lat === "number" && typeof lng === "number";
  const categories = [...new Set((place.types ?? []).map(categoryFromType).filter(Boolean) as string[])].slice(0, 4);

  return {
    id,
    provider: "google_places",
    name,
    rating: typeof place.rating === "number" ? place.rating : undefined,
    reviewCount: typeof place.userRatingCount === "number" ? place.userRatingCount : undefined,
    categories: categories.length ? categories : ["Restaurant"],
    address: place.formattedAddress,
    distanceMiles: hasLocation ? distanceMiles(origin, { lat, lng }) : undefined,
    photoUrl: buildPhotoUrl(place.photos?.[0]?.name),
    isOpen:
      typeof place.currentOpeningHours?.openNow === "boolean"
        ? place.currentOpeningHours.openNow
        : undefined,
    priceLevel: priceLevelToNumber(place.priceLevel),
    latitude: hasLocation ? lat : undefined,
    longitude: hasLocation ? lng : undefined,
  };
}

export const MOCK_RESTAURANTS: Restaurant[] = [
  {
    id: "mock-pizza-palace",
    provider: "mock",
    name: "Pizza Palace",
    rating: 4.7,
    reviewCount: 842,
    categories: ["Pizza", "Italian", "Pasta"],
    address: "Nearby",
    distanceMiles: 1.2,
    isOpen: true,
    priceLevel: 2,
  },
  {
    id: "mock-burger-lab",
    provider: "mock",
    name: "The Burger Lab",
    rating: 4.5,
    reviewCount: 613,
    categories: ["Burgers", "American", "Fries"],
    address: "Nearby",
    distanceMiles: 1.8,
    isOpen: true,
    priceLevel: 2,
  },
  {
    id: "mock-spice-route",
    provider: "mock",
    name: "Spice Route",
    rating: 4.6,
    reviewCount: 401,
    categories: ["Indian", "Spicy", "Vegetarian"],
    address: "Nearby",
    distanceMiles: 2.3,
    isOpen: true,
    priceLevel: 2,
  },
  {
    id: "mock-fresh-beet",
    provider: "mock",
    name: "Fresh & Beet",
    rating: 4.4,
    reviewCount: 288,
    categories: ["Healthy", "Salads", "Smoothies"],
    address: "Nearby",
    distanceMiles: 0.9,
    isOpen: true,
    priceLevel: 1,
  },
];

function fallbackResponse(): NearbyRestaurantsResponse {
  return { restaurants: MOCK_RESTAURANTS, source: "mock", fallback: true };
}

function cacheKey(input: NearbyRestaurantsQuery): string {
  const lat = Math.round(input.lat * 1_000) / 1_000;
  const lng = Math.round(input.lng * 1_000) / 1_000;
  const query = input.query?.trim().toLowerCase() ?? "";
  return `${lat}:${lng}:${Math.round(input.radius)}:${query}`;
}

async function requestGooglePlaces(input: NearbyRestaurantsQuery, apiKey: string): Promise<GooglePlace[]> {
  const hasQuery = Boolean(input.query?.trim());
  const url = hasQuery ? GOOGLE_TEXT_SEARCH_URL : GOOGLE_NEARBY_URL;
  const body = hasQuery
    ? {
        textQuery: `${input.query} restaurants`,
        maxResultCount: 12,
        locationBias: {
          circle: {
            center: { latitude: input.lat, longitude: input.lng },
            radius: input.radius,
          },
        },
      }
    : {
        includedTypes: ["restaurant"],
        maxResultCount: 12,
        rankPreference: "DISTANCE",
        locationRestriction: {
          circle: {
            center: { latitude: input.lat, longitude: input.lng },
            radius: input.radius,
          },
        },
      };

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": GOOGLE_FIELD_MASK,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Google Places request failed (${res.status}): ${detail.slice(0, 180)}`);
  }

  const data = (await res.json()) as { places?: GooglePlace[] };
  return Array.isArray(data.places) ? data.places : [];
}

export async function getNearbyRestaurants(input: NearbyRestaurantsQuery): Promise<NearbyRestaurantsResponse> {
  const key = cacheKey(input);
  const cached = nearbyCache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.value;

  const apiKey = process.env.GOOGLE_PLACES_API_KEY?.trim();
  if (!apiKey) {
    const fallback = fallbackResponse();
    nearbyCache.set(key, { value: fallback, expiresAt: Date.now() + CACHE_TTL_MS });
    return fallback;
  }

  try {
    const places = await requestGooglePlaces(input, apiKey);
    const restaurants = places
      .map((place) => normalizeGooglePlace(place, { lat: input.lat, lng: input.lng }))
      .filter(Boolean) as Restaurant[];
    const value =
      restaurants.length > 0
        ? { restaurants, source: "google_places" as const, fallback: false }
        : fallbackResponse();
    nearbyCache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
    return value;
  } catch (err) {
    console.warn(`[restaurants] provider fallback: ${err instanceof Error ? err.message : String(err)}`);
    const fallback = fallbackResponse();
    nearbyCache.set(key, { value: fallback, expiresAt: Date.now() + CACHE_TTL_MS });
    return fallback;
  }
}

export async function fetchGooglePhoto(name: string): Promise<{ contentType: string; bytes: Buffer }> {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY?.trim();
  if (!apiKey) throw Object.assign(new Error("Google Places API key is not configured"), { status: 404 });

  const url = new URL(`https://places.googleapis.com/v1/${name}/media`);
  url.searchParams.set("maxWidthPx", "720");
  url.searchParams.set("skipHttpRedirect", "true");

  const mediaRes = await fetch(url, {
    headers: { "X-Goog-Api-Key": apiKey },
  });
  if (!mediaRes.ok) throw Object.assign(new Error("Could not load restaurant photo"), { status: 502 });
  const media = (await mediaRes.json()) as { photoUri?: string };
  if (!media.photoUri) throw Object.assign(new Error("Restaurant photo unavailable"), { status: 404 });

  const imageRes = await fetch(media.photoUri);
  if (!imageRes.ok) throw Object.assign(new Error("Could not fetch restaurant photo"), { status: 502 });
  const arrayBuffer = await imageRes.arrayBuffer();
  return {
    contentType: imageRes.headers.get("content-type") ?? "image/jpeg",
    bytes: Buffer.from(arrayBuffer),
  };
}
