import type { MenuItemDto, Restaurant } from "@virido/shared";

/** Demo multi-restaurant metadata. Live discovery maps into this UI shape. */
export type HomeRestaurantPreview = {
  id: string;
  provider?: Restaurant["provider"];
  name: string;
  cuisines: string;
  rating: number;
  etaMin: number;
  etaMax: number;
  feeLabel: string;
  promo?: string;
  photoUrl?: string;
  distanceMiles?: number;
  /** Passed to ImageWithFallback when no photo URL is available. */
  imageGradient: string;
  cuisineTags: string[];
};

export const HOME_RESTAURANTS: HomeRestaurantPreview[] = [
  {
    id: "pizza-palace",
    name: "Pizza Palace",
    cuisines: "Italian - Pizza - Pasta",
    rating: 4.7,
    etaMin: 25,
    etaMax: 35,
    feeLabel: "$2.99 delivery",
    promo: "20% OFF up to $5",
    imageGradient: "tomato",
    cuisineTags: ["pizza", "italian", "all"],
  },
  {
    id: "burger-lab",
    name: "The Burger Lab",
    cuisines: "American - Burgers - Fries",
    rating: 4.5,
    etaMin: 20,
    etaMax: 30,
    feeLabel: "$1.99 delivery",
    promo: "Free fries $25+",
    imageGradient: "amber",
    cuisineTags: ["burgers", "american", "all"],
  },
  {
    id: "zen-garden",
    name: "Zen Garden",
    cuisines: "Asian - Sushi - Bowls",
    rating: 4.8,
    etaMin: 30,
    etaMax: 45,
    feeLabel: "$3.49 delivery",
    imageGradient: "sage",
    cuisineTags: ["asian", "healthy", "all"],
  },
  {
    id: "spice-route",
    name: "Spice Route",
    cuisines: "Indian - Curry - Vegan",
    rating: 4.6,
    etaMin: 35,
    etaMax: 50,
    feeLabel: "$2.49 delivery",
    promo: "Thali Tuesday",
    imageGradient: "berry",
    cuisineTags: ["indian", "healthy", "all"],
  },
  {
    id: "fresh-beet",
    name: "Fresh & Beet",
    cuisines: "Healthy - Salads - Smoothies",
    rating: 4.4,
    etaMin: 15,
    etaMax: 25,
    feeLabel: "$0.99 delivery",
    imageGradient: "sage",
    cuisineTags: ["healthy", "desserts", "all"],
  },
  {
    id: "sweet-spoon",
    name: "Sweet Spoon",
    cuisines: "Desserts - Bakery - Coffee",
    rating: 4.9,
    etaMin: 18,
    etaMax: 28,
    feeLabel: "$2.49 delivery",
    imageGradient: "cream",
    cuisineTags: ["desserts", "all"],
  },
];

export const HOME_CUISINE_CHIPS: { id: string; label: string; emoji: string }[] = [
  { id: "all", label: "All", emoji: "\u25A6" },
  { id: "pizza", label: "Pizza", emoji: "\u{1F355}" },
  { id: "burgers", label: "Burgers", emoji: "\u{1F354}" },
  { id: "asian", label: "Asian", emoji: "\u{1F35C}" },
  { id: "indian", label: "Indian", emoji: "\u{1F35B}" },
  { id: "healthy", label: "Healthy", emoji: "\u{1F957}" },
  { id: "desserts", label: "Desserts", emoji: "\u{1F370}" },
];

const GRADIENTS = ["tomato", "amber", "sage", "berry", "cream", "espresso"] as const;

function cuisineTags(categories: string[]): string[] {
  const tags = new Set(["all"]);
  for (const raw of categories) {
    const c = raw.toLowerCase();
    if (/pizza|italian/.test(c)) tags.add("pizza");
    if (/burger|american/.test(c)) tags.add("burgers");
    if (/asian|thai|chinese|japanese|korean|sushi|ramen/.test(c)) tags.add("asian");
    if (/indian|curry/.test(c)) tags.add("indian");
    if (/healthy|salad|vegan|vegetarian|smoothie|fresh/.test(c)) tags.add("healthy");
    if (/dessert|bakery|coffee|cafe|ice cream/.test(c)) tags.add("desserts");
  }
  return [...tags];
}

export function previewFromRestaurant(restaurant: Restaurant, index: number): HomeRestaurantPreview {
  const distance = restaurant.distanceMiles ?? 2.5;
  const etaMin = Math.max(15, Math.round(16 + distance * 5));
  const etaMax = etaMin + 12;
  const categories = restaurant.categories.length ? restaurant.categories : ["Restaurant"];
  const fee = distance <= 1 ? "$0.99 delivery" : distance <= 3 ? "$2.49 delivery" : "$3.99 delivery";
  const promo =
    restaurant.isOpen === false
      ? "Closed now"
      : restaurant.provider === "mock"
        ? "MVP demo menu"
        : restaurant.rating && restaurant.rating >= 4.7
          ? "Highly rated"
          : undefined;

  return {
    id: restaurant.id,
    provider: restaurant.provider,
    name: restaurant.name,
    cuisines: categories.slice(0, 3).join(" - "),
    rating: restaurant.rating ?? 4.4,
    etaMin,
    etaMax,
    feeLabel: fee,
    promo,
    photoUrl: restaurant.photoUrl,
    distanceMiles: restaurant.distanceMiles,
    imageGradient: GRADIENTS[index % GRADIENTS.length],
    cuisineTags: cuisineTags(categories),
  };
}

export function restaurantIndexById(id: string): number {
  const i = HOME_RESTAURANTS.findIndex((r) => r.id === id);
  return i >= 0 ? i : 0;
}

/** Split flat menu across demo restaurants so each venue gets a slice of items. */
export function menuItemsForRestaurant(items: MenuItemDto[], restaurantIndex: number): MenuItemDto[] {
  const n = HOME_RESTAURANTS.length;
  if (n === 0) return items;
  return items.filter((_, idx) => idx % n === restaurantIndex);
}

export function previewForRestaurantId(id: string): HomeRestaurantPreview | undefined {
  return HOME_RESTAURANTS.find((r) => r.id === id);
}
