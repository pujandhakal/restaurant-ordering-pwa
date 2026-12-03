import { Category } from './category.model';
import { MenuItem } from './menu-item.model';
import { Restaurant } from './restaurant.model';

/** Everything the ordering experience needs from the restaurant, loaded together. */
export interface Catalog {
  readonly restaurant: Restaurant;
  /** Sorted by `sortOrder`. Only categories that contain at least one item. */
  readonly categories: readonly Category[];
  readonly items: readonly MenuItem[];
}
