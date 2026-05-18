import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const PLACEHOLDER =
  "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80";

type ModOpt = { id: string; name: string; priceDelta?: number; value: string };
type ModGroup = {
  name: string;
  required?: boolean;
  minSelect?: number;
  maxSelect?: number;
  options: ModOpt[];
};

async function main() {
  await prisma.modifierOption.deleteMany();
  await prisma.modifierGroup.deleteMany();
  await prisma.menuItem.deleteMany();
  await prisma.category.deleteMany();

  const categories = [
    { id: "cat_burgers", name: "Burgers & Sandwiches", displayOrder: 1 },
    { id: "cat_bowls", name: "Bowls", displayOrder: 2 },
    { id: "cat_sides", name: "Sides", displayOrder: 3 },
    { id: "cat_drinks", name: "Drinks", displayOrder: 4 },
    { id: "cat_desserts", name: "Desserts", displayOrder: 5 },
  ];
  for (const c of categories) await prisma.category.create({ data: c });

  async function mkItem(payload: {
    id: string;
    name: string;
    description: string;
    price: number;
    categoryId: string;
    imageGradient: string;
    tags: string[];
    aliases: string[];
    spiceLevel: number;
    calories?: number;
    approxPrepMinutes?: number;
    mods: ModGroup[];
    imageUrl?: string | null;
  }) {
    const groups = payload.mods.map((g, idx) => {
      const required = g.required ?? false;
      return {
        id: `${payload.id}_grp_${idx}`,
        name: g.name,
        minSelect: g.minSelect ?? (required ? 1 : 0),
        maxSelect: g.maxSelect ?? Math.max(1, g.options.length),
        required,
        options: { create: g.options },
      };
    });

    await prisma.menuItem.create({
      data: {
        id: payload.id,
        name: payload.name,
        description: payload.description,
        price: payload.price,
        categoryId: payload.categoryId,
        imageUrl: payload.imageUrl ?? PLACEHOLDER,
        imageGradient: payload.imageGradient,
        isAvailable: true,
        tags: payload.tags.join(","),
        aliases: payload.aliases.join(","),
        spiceLevel: payload.spiceLevel,
        calories: payload.calories ?? null,
        approxPrepMinutes: payload.approxPrepMinutes ?? 15,
        modifierGroups: { create: groups },
      },
    });
  }

  await mkItem({
    id: "spicy_chicken_sandwich",
    name: "Spicy Chicken Sandwich",
    description: "Crispy chicken breast, tangy slaw, house aioli.",
    price: 12.99,
    categoryId: "cat_burgers",
    imageGradient: "tomato",
    tags: ["spicy", "poultry", "contains-chicken"],
    aliases: ["spicy chicken sandwich", "spicy chicken", "hot chicken sandwich", "scs"],
    spiceLevel: 3,
    approxPrepMinutes: 18,
    mods: [
      {
        name: "Spice Level",
        required: true,
        options: [
          { id: "spicy_lvl_mild", name: "Mild", value: "mild" },
          { id: "spicy_lvl_regular", name: "Spicy", value: "spicy" },
          { id: "spicy_lvl_x", name: "Extra Spicy", value: "extra_spicy", priceDelta: 0 },
        ],
      },
      {
        name: "Size",
        options: [
          { id: "scs_size_reg", name: "Regular Size", value: "regular" },
          { id: "scs_size_lg", name: "Large Size", value: "large", priceDelta: 1.5 },
        ],
      },
      {
        name: "Add-ons",
        maxSelect: 4,
        options: [
          { id: "scs_no_pickles", name: "No Pickles", value: "no_pickles" },
          { id: "scs_no_onions", name: "No Onions", value: "no_onions" },
          { id: "scs_extra_cheese", name: "Extra Cheese", value: "extra_cheese", priceDelta: 1 },
          { id: "scs_extra_sauce", name: "Extra Sauce", value: "extra_sauce" },
        ],
      },
    ],
  });

  await mkItem({
    id: "classic_bistro_burger",
    name: "Classic Bistro Burger",
    description: "Two patties, American cheese, bistro sauce, brioche bun.",
    price: 14.49,
    categoryId: "cat_burgers",
    imageGradient: "amber",
    tags: [],
    aliases: ["classic burger", "bistro burger", "double burger", "burger"],
    spiceLevel: 0,
    approxPrepMinutes: 20,
    mods: [
      {
        name: "Bread",
        options: [
          { id: "cbb_bread_wheat", name: "Whole Wheat", value: "whole_wheat" },
          { id: "cbb_bread_gf", name: "Gluten-Free Bun", value: "gluten_free", priceDelta: 1 },
        ],
      },
      {
        name: "Customizations",
        maxSelect: 4,
        options: [
          { id: "cbb_no_onions", name: "No Onions", value: "no_onions" },
          { id: "cbb_no_pickles", name: "No Pickles", value: "no_pickles" },
          { id: "cbb_extra_cheese", name: "Extra Cheese", value: "extra_cheese", priceDelta: 1 },
          { id: "cbb_avocado", name: "Add Avocado", value: "add_avocado", priceDelta: 1.5 },
        ],
      },
      {
        name: "Combo",
        options: [{ id: "cbb_combo", name: "Make it a Combo", value: "combo", priceDelta: 4 }],
      },
    ],
  });

  await mkItem({
    id: "truffle_mushroom_burger",
    name: "Truffle Mushroom Burger",
    description: "Wagyu blend, truffle aioli, roasted mushrooms.",
    price: 16.99,
    categoryId: "cat_burgers",
    imageGradient: "espresso",
    tags: [],
    aliases: ["truffle burger"],
    spiceLevel: 0,
    approxPrepMinutes: 22,
    mods: [],
  });

  await mkItem({
    id: "grilled_chicken_bowl",
    name: "Grilled Chicken Bowl",
    description: "Citrus marinated chicken over grains and roasted veg.",
    price: 13.49,
    categoryId: "cat_bowls",
    imageGradient: "sage",
    tags: ["contains-chicken", "high-protein"],
    aliases: ["chicken bowl", "grilled chicken"],
    spiceLevel: 0,
    approxPrepMinutes: 16,
    mods: [
      {
        name: "Base",
        required: true,
        options: [
          { id: "gcb_base_rice", name: "Brown Rice", value: "brown_rice" },
          { id: "gcb_base_quinoa", name: "Quinoa", value: "quinoa" },
          { id: "gcb_base_greens", name: "Mixed Greens", value: "greens" },
        ],
      },
      {
        name: "Sauce",
        options: [
          { id: "gcb_sauce_tahini", name: "Lemon Tahini", value: "tahini" },
          { id: "gcb_sauce_chimi", name: "Chimichurri", value: "chimichurri" },
          { id: "gcb_sauce_yogurt", name: "Garlic Yogurt", value: "garlic_yogurt" },
        ],
      },
    ],
  });

  await mkItem({
    id: "vegan_harvest_bowl",
    name: "Vegan Harvest Bowl",
    description: "Seasonal vegetables, chickpeas, lemon tahini.",
    price: 12.49,
    categoryId: "cat_bowls",
    imageGradient: "sage",
    tags: ["vegetarian", "vegan"],
    aliases: ["vegan bowl"],
    spiceLevel: 0,
    approxPrepMinutes: 14,
    mods: [
      {
        name: "Base",
        required: true,
        options: [
          { id: "vhb_base_rice", name: "Brown Rice", value: "brown_rice" },
          { id: "vhb_base_quinoa", name: "Quinoa", value: "quinoa" },
          { id: "vhb_base_greens", name: "Mixed Greens", value: "greens" },
        ],
      },
    ],
  });

  await mkItem({
    id: "caesar_salad",
    name: "Caesar Salad",
    description: "Romaine, parmesan crisps, caesar dressing.",
    price: 9.49,
    categoryId: "cat_bowls",
    imageGradient: "cream",
    tags: [],
    aliases: [],
    spiceLevel: 0,
    approxPrepMinutes: 12,
    mods: [
      {
        name: "Add Protein",
        options: [
          { id: "csl_add_chicken", name: "Add Grilled Chicken", value: "add_chicken", priceDelta: 4 },
          { id: "csl_add_shrimp", name: "Add Shrimp", value: "add_shrimp", priceDelta: 5 },
        ],
      },
    ],
  });

  await mkItem({
    id: "garlic_parmesan_fries",
    name: "Garlic Parmesan Fries",
    description: "Crispy fries tossed with parmesan and parsley.",
    price: 6.49,
    categoryId: "cat_sides",
    imageGradient: "amber",
    tags: [],
    aliases: ["fries", "garlic fries", "parmesan fries"],
    spiceLevel: 1,
    approxPrepMinutes: 11,
    mods: [
      {
        name: "Size",
        required: true,
        options: [
          { id: "gpf_size_sm", name: "Small", value: "small" },
          { id: "gpf_size_md", name: "Medium", value: "medium", priceDelta: 1 },
          { id: "gpf_size_lg", name: "Large", value: "large", priceDelta: 2 },
        ],
      },
    ],
  });

  await mkItem({
    id: "sweet_potato_fries",
    name: "Sweet Potato Fries",
    description: "Baked wedges with maple-chipotle drizzle.",
    price: 6.99,
    categoryId: "cat_sides",
    imageGradient: "tomato",
    tags: [],
    aliases: ["sweet fries"],
    spiceLevel: 0,
    approxPrepMinutes: 12,
    mods: [
      {
        name: "Size",
        required: true,
        options: [
          { id: "spf_size_sm", name: "Small", value: "small" },
          { id: "spf_size_md", name: "Medium", value: "medium", priceDelta: 1 },
          { id: "spf_size_lg", name: "Large", value: "large", priceDelta: 2 },
        ],
      },
    ],
  });

  await mkItem({
    id: "mac_and_cheese",
    name: "Mac and Cheese",
    description: "Cavatappi baked with sharp cheddar fondue.",
    price: 7.99,
    categoryId: "cat_sides",
    imageGradient: "cream",
    tags: ["vegetarian"],
    aliases: [],
    spiceLevel: 0,
    approxPrepMinutes: 13,
    mods: [],
  });

  await mkItem({
    id: "still_water",
    name: "Still Water",
    description: "Chilled purified water.",
    price: 2.49,
    categoryId: "cat_drinks",
    imageGradient: "cream",
    tags: [],
    aliases: ["water", "bottled water", "flat water"],
    spiceLevel: 0,
    approxPrepMinutes: 4,
    mods: [
      {
        name: "Size",
        required: true,
        options: [
          { id: "water_size_regular", name: "Regular", value: "regular" },
          { id: "water_size_large", name: "Large Bottle", value: "large", priceDelta: 0.5 },
        ],
      },
    ],
  });

  await mkItem({
    id: "sparkling_water",
    name: "Sparkling Water",
    description: "Lightly carbonated sparkling water.",
    price: 3.49,
    categoryId: "cat_drinks",
    imageGradient: "cream",
    tags: [],
    aliases: [],
    spiceLevel: 0,
    approxPrepMinutes: 4,
    mods: [],
  });

  await mkItem({
    id: "iced_tea",
    name: "Iced Tea",
    description: "Black tea steeped daily, lightly sweet.",
    price: 3.99,
    categoryId: "cat_drinks",
    imageGradient: "amber",
    tags: [],
    aliases: [],
    spiceLevel: 0,
    approxPrepMinutes: 5,
    mods: [
      {
        name: "Size",
        required: true,
        options: [
          { id: "tea_size_sm", name: "Small", value: "small" },
          { id: "tea_size_md", name: "Medium", value: "medium", priceDelta: 0.75 },
          { id: "tea_size_lg", name: "Large", value: "large", priceDelta: 1.5 },
        ],
      },
    ],
  });

  await mkItem({
    id: "lemonade",
    name: "Lemonade",
    description: "House-made lemonade with mint.",
    price: 4.49,
    categoryId: "cat_drinks",
    imageGradient: "cream",
    tags: [],
    aliases: [],
    spiceLevel: 0,
    approxPrepMinutes: 6,
    mods: [
      {
        name: "Size",
        required: true,
        options: [
          { id: "lem_size_sm", name: "Small", value: "small" },
          { id: "lem_size_md", name: "Medium", value: "medium", priceDelta: 0.75 },
          { id: "lem_size_lg", name: "Large", value: "large", priceDelta: 1.5 },
        ],
      },
    ],
  });

  await mkItem({
    id: "chocolate_lava_cake",
    name: "Chocolate Lava Cake",
    description: "Warm chocolate center served with chantilly.",
    price: 7.49,
    categoryId: "cat_desserts",
    imageGradient: "berry",
    tags: [],
    aliases: [],
    spiceLevel: 0,
    approxPrepMinutes: 14,
    mods: [],
  });

  await mkItem({
    id: "ny_cheesecake",
    name: "New York Cheesecake",
    description: "Creamy cheesecake with salted caramel.",
    price: 7.99,
    categoryId: "cat_desserts",
    imageGradient: "cream",
    tags: [],
    aliases: [],
    spiceLevel: 0,
    approxPrepMinutes: 12,
    mods: [],
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
