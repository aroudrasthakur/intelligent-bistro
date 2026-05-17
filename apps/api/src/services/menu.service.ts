import { prisma } from "../prisma/client.js";
import type { MenuResponse } from "@virido/shared";

function csvToTags(csv: string): string[] {
  return csv
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function getFullMenuJson(): Promise<MenuResponse> {
  const categories = await prisma.category.findMany({
    orderBy: { displayOrder: "asc" },
  });
  const items = await prisma.menuItem.findMany({
    include: {
      modifierGroups: { include: { options: true } },
    },
    orderBy: { name: "asc" },
  });

  const itemsDto = items.map((i) => ({
    id: i.id,
    name: i.name,
    description: i.description,
    price: i.price,
    categoryId: i.categoryId,
    imageUrl: i.imageUrl,
    imageGradient: i.imageGradient,
    isAvailable: i.isAvailable,
    tags: csvToTags(i.tags),
    aliases: csvToTags(i.aliases),
    spiceLevel: i.spiceLevel,
    calories: i.calories,
    approxPrepMinutes: i.approxPrepMinutes ?? 15,
    modifierGroups: i.modifierGroups.map((g) => ({
      id: g.id,
      name: g.name,
      minSelect: g.minSelect,
      maxSelect: g.maxSelect,
      required: g.required,
      options: g.options.map((o) => ({
        id: o.id,
        name: o.name,
        priceDelta: o.priceDelta,
        value: o.value,
      })),
    })),
  }));

  const categoriesDto = categories.map((c) => ({
    id: c.id,
    name: c.name,
    displayOrder: c.displayOrder,
  }));

  return { categories: categoriesDto, items: itemsDto };
}
