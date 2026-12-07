import { ImageAsset } from './image.model';
import { MinorUnits } from './money.model';

export const MENU_ITEM_TAGS = [
  'vegetarian',
  'vegan',
  'spicy',
  'gluten-free',
  'popular',
  'new',
] as const;
export type MenuItemTag = (typeof MENU_ITEM_TAGS)[number];

export interface Ingredient {
  readonly name: string;
  /** Its drawing: `assets/images/food-art/<art>.svg`. */
  readonly art: string;
}

export interface MenuItem {
  readonly id: string;
  /** URL-safe identifier used in `/menu/:itemSlug`. */
  readonly slug: string;
  readonly categoryId: string;
  readonly name: string;
  readonly description: string;
  readonly priceMinor: MinorUnits;
  readonly image: ImageAsset;
  /** The dish's signature colour (`#rrggbb`), used to tint its cards. */
  readonly color?: string;
  /** The main ingredients (not a complete allergen list), most characteristic first. */
  readonly ingredients?: readonly Ingredient[];
  readonly tags: readonly MenuItemTag[];
  readonly isAvailable: boolean;
  readonly calories: number | null;
}
