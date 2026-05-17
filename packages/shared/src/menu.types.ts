export type ModifierOptionDto = {
  id: string;
  name: string;
  priceDelta: number;
  value: string;
};

export type ModifierGroupDto = {
  id: string;
  name: string;
  minSelect: number;
  maxSelect: number;
  required: boolean;
  options: ModifierOptionDto[];
};

export type MenuItemDto = {
  id: string;
  name: string;
  description: string;
  price: number;
  categoryId: string;
  imageUrl?: string | null;
  imageGradient: string;
  isAvailable: boolean;
  tags: string[];
  aliases: string[];
  spiceLevel: number;
  calories?: number | null;
  /** Typical prep time per unit for kitchen scheduling (minutes). */
  approxPrepMinutes: number;
  modifierGroups: ModifierGroupDto[];
};

export type CategoryDto = {
  id: string;
  name: string;
  displayOrder: number;
};

export type MenuResponse = {
  categories: CategoryDto[];
  items: MenuItemDto[];
};
