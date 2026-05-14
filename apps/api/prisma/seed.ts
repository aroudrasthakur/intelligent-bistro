import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const PLACEHOLDER =
  "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80";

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

  type Mod = { id: string; name: string; priceDelta?: number; value: string };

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
    mods: Mod[][];
    imageUrl?: string | null;
  }) {
    const groups = payload.mods.map((opts, idx) => ({
      id: `${payload.id}_grp_${idx}`,
      name: idx === 0 ? "Customization" : `Options ${idx + 1}`,
      minSelect: 0,
      maxSelect: Math.max(1, opts.length),
      required: false,
      options: { create: opts },
    }));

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
    mods: [
      [
        { id: "spicy_lvl_mild", name: "Mild", value: "mild" },
        { id: "spicy_lvl_regular", name: "Spicy", value: "spicy" },
        { id: "spicy_lvl_x", name: "Extra Spicy", value: "extra_spicy", priceDelta: 0 },
      ],
      [
        { id: "scs_size_reg", name: "Regular Size", value: "regular" },
        { id: "scs_size_lg", name: "Large Size", value: "large", priceDelta: 1.5 },
      ],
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
    mods: [
      [
        { id: "cbb_no_onions", name: "No Onions", value: "no_onions" },
        { id: "cbb_no_pickles", name: "No Pickles", value: "no_pickles" },
      ],
      [{ id: "cbb_combo", name: "Make it a Combo", value: "combo", priceDelta: 4 }],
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
    mods: [],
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
    mods: [],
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
    mods: [],
  });

  await mkItem({
    id: "garlic_parmesan_fries",
    name: "Garlic Parmesan Fries",
    description: "Crispy fries tossed with parmesan and parsley.",
    price: 6.49,
    categoryId: "cat_sides",
    imageGradient: "amber",
    tags: [],
    aliases: [],
    spiceLevel: 1,
    mods: [],
  });

  await mkItem({
    id: "sweet_potato_fries",
    name: "Sweet Potato Fries",
    description: "Baked wedges with maple-chipotle drizzle.",
    price: 6.99,
    categoryId: "cat_sides",
    imageGradient: "tomato",
    tags: [],
    aliases: [],
    spiceLevel: 0,
    mods: [],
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
    mods: [[{ id: "water_size_large", name: "Large Bottle", value: "large", priceDelta: 0.5 }]],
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
    mods: [],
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
    mods: [],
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
