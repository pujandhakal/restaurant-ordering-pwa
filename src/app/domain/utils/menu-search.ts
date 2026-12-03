import { Category, MenuItem } from '../models';

/** Lower-cases and strips accents so "Crème" matches "creme". */
export function normaliseSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export interface MenuFilter {
  readonly term: string;
  /** Category slug, or `null` for all categories. */
  readonly categorySlug: string | null;
}

/**
 * Filters menu items by category and free-text search. Every word of the term must match
 * the item's name, description, tags or category name (in any order).
 */
export function filterMenuItems(
  items: readonly MenuItem[],
  categories: readonly Category[],
  filter: MenuFilter,
): MenuItem[] {
  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const selected = filter.categorySlug
    ? (categories.find((c) => c.slug === filter.categorySlug)?.id ?? null)
    : null;
  const words = normaliseSearchText(filter.term).split(/\s+/).filter(Boolean);

  return items.filter((item) => {
    if (filter.categorySlug && item.categoryId !== selected) {
      return false;
    }
    if (words.length === 0) {
      return true;
    }
    const haystack = normaliseSearchText(
      [
        item.name,
        item.description,
        item.tags.join(' '),
        categoryById.get(item.categoryId)?.name ?? '',
      ].join(' '),
    );
    return words.every((word) => haystack.includes(word));
  });
}
