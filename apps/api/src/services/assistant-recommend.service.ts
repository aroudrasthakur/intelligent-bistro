import type {
  AssistantRecommendation,
  AssistantRecommendBody,
  AssistantRecommendResponse,
  Restaurant,
} from "@virido/shared";

function haystack(r: Restaurant): string {
  return `${r.name} ${r.categories.join(" ")} ${r.address ?? ""}`.toLowerCase();
}

function scoreRestaurant(message: string, r: Restaurant): { score: number; reasons: string[] } {
  const m = message.toLowerCase();
  const h = haystack(r);
  let score = 0;
  const reasons: string[] = [];

  if (typeof r.rating === "number") {
    score += r.rating / 5;
    if (r.rating >= 4.5) reasons.push(`strong ${r.rating.toFixed(1)} rating`);
  }
  if (typeof r.reviewCount === "number") score += Math.min(r.reviewCount / 1000, 0.6);
  if (r.isOpen === true) score += 0.35;
  if (typeof r.distanceMiles === "number") score += Math.max(0, 0.8 - r.distanceMiles / 10);

  if (/\bhealthy|salad|light|vegan|vegetarian\b/.test(m) && /healthy|salad|smoothie|vegan|vegetarian|fresh/.test(h)) {
    score += 1.4;
    reasons.push("matches a healthier request");
  }
  if (/\bspicy|heat|hot|curry|indian|mexican\b/.test(m) && /spicy|indian|curry|mexican|thai|sichuan/.test(h)) {
    score += 1.4;
    reasons.push("fits the spicy flavor profile");
  }
  if (/\bcheap|budget|affordable|low cost|inexpensive\b/.test(m)) {
    if ((r.priceLevel ?? 2) <= 1) {
      score += 1.2;
      reasons.push("looks budget-friendly");
    } else if ((r.priceLevel ?? 2) <= 2) {
      score += 0.55;
      reasons.push("moderate price level");
    }
  }
  if (/\bfast|quick|soon|asap|nearby|close\b/.test(m)) {
    if ((r.distanceMiles ?? 99) <= 1.5) {
      score += 1.2;
      reasons.push("one of the closest options");
    } else if ((r.distanceMiles ?? 99) <= 3) {
      score += 0.65;
      reasons.push("reasonably nearby");
    }
  }

  return { score, reasons };
}

export function recommendRestaurants(body: AssistantRecommendBody): AssistantRecommendResponse {
  const restaurants = body.restaurants.slice(0, 40);
  if (restaurants.length === 0) {
    return {
      reply: "I need nearby restaurants before I can recommend one. Try enabling location and refreshing the list.",
      recommendations: [],
    };
  }

  const ranked = restaurants
    .map((restaurant) => {
      const scored = scoreRestaurant(body.message, restaurant);
      return { restaurant, ...scored };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const recommendations: AssistantRecommendation[] = ranked.map((item, index) => ({
    restaurantId: item.restaurant.id,
    reason:
      item.reasons[0] ??
      (item.restaurant.rating
        ? `best available match with a ${item.restaurant.rating.toFixed(1)} rating`
        : "best available match from the nearby list"),
    confidence: Math.max(0.35, Math.min(0.95, 0.82 - index * 0.12 + item.score / 20)),
  }));

  const top = ranked[0]?.restaurant;
  const metadataNote = ranked.some((item) => item.reasons.length > 0)
    ? ""
    : " I do not have full menus yet, so this is a best-effort pick from ratings, distance, and categories.";

  return {
    reply: top
      ? `I recommend ${top.name}.${metadataNote}`
      : "I could not confidently rank the nearby restaurants yet.",
    recommendations,
  };
}
