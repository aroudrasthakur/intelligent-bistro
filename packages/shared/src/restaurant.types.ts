import { z } from "zod";

export const RestaurantProviderSchema = z.enum(["google_places", "mock"]);

export const RestaurantSchema = z.object({
  id: z.string(),
  provider: RestaurantProviderSchema,
  name: z.string(),
  rating: z.number().min(0).max(5).optional(),
  reviewCount: z.number().int().nonnegative().optional(),
  categories: z.array(z.string()),
  address: z.string().optional(),
  distanceMiles: z.number().nonnegative().optional(),
  photoUrl: z.string().optional(),
  isOpen: z.boolean().optional(),
  priceLevel: z.number().int().min(0).max(4).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
});

export const NearbyRestaurantsQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radius: z.coerce.number().min(100).max(50_000).default(3_000),
  query: z.string().trim().min(1).max(120).optional(),
});

export const NearbyRestaurantsResponseSchema = z.object({
  restaurants: z.array(RestaurantSchema),
  source: RestaurantProviderSchema,
  fallback: z.boolean(),
});

export const AssistantRecommendBodySchema = z.object({
  message: z.string().trim().min(1).max(1_000),
  location: z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
  }),
  restaurants: z.array(RestaurantSchema).max(40),
  preferences: z.record(z.unknown()).optional(),
});

export const AssistantRecommendationSchema = z.object({
  restaurantId: z.string(),
  reason: z.string(),
  confidence: z.number().min(0).max(1),
});

export const AssistantRecommendResponseSchema = z.object({
  reply: z.string(),
  recommendations: z.array(AssistantRecommendationSchema),
});

export type RestaurantProvider = z.infer<typeof RestaurantProviderSchema>;
export type Restaurant = z.infer<typeof RestaurantSchema>;
export type NearbyRestaurantsQuery = z.infer<typeof NearbyRestaurantsQuerySchema>;
export type NearbyRestaurantsResponse = z.infer<typeof NearbyRestaurantsResponseSchema>;
export type AssistantRecommendBody = z.infer<typeof AssistantRecommendBodySchema>;
export type AssistantRecommendation = z.infer<typeof AssistantRecommendationSchema>;
export type AssistantRecommendResponse = z.infer<typeof AssistantRecommendResponseSchema>;
