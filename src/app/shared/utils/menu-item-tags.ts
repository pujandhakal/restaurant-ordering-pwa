import { MenuItemTag } from '@domain/models';

export type TagTone = 'diet' | 'spicy' | 'highlight';

/** How a menu item tag is shown as a badge. */
export interface TagBadge {
  readonly tag: MenuItemTag;
  readonly label: string;
  /** PrimeIcons class. */
  readonly icon: string;
  readonly tone: TagTone;
}

const BADGES: Readonly<Record<MenuItemTag, TagBadge>> = {
  vegan: { tag: 'vegan', label: 'Vegan', icon: 'pi-heart', tone: 'diet' },
  vegetarian: { tag: 'vegetarian', label: 'Vegetarian', icon: 'pi-heart', tone: 'diet' },
  'gluten-free': {
    tag: 'gluten-free',
    label: 'Gluten-free',
    icon: 'pi-check-circle',
    tone: 'diet',
  },
  spicy: { tag: 'spicy', label: 'Spicy', icon: 'pi-bolt', tone: 'spicy' },
  new: { tag: 'new', label: 'New', icon: 'pi-star', tone: 'highlight' },
  popular: { tag: 'popular', label: 'Popular', icon: 'pi-thumbs-up', tone: 'highlight' },
};

/** Display order: dietary information first, because it matters most when choosing. */
const ORDER: readonly MenuItemTag[] = [
  'vegan',
  'vegetarian',
  'gluten-free',
  'spicy',
  'new',
  'popular',
];

/**
 * Badges for a menu item's tags, most important first. "Vegetarian" is dropped when "Vegan" is
 * present (it is implied).
 */
export function toTagBadges(tags: readonly MenuItemTag[], limit = ORDER.length): TagBadge[] {
  return ORDER.filter((tag) => tags.includes(tag))
    .filter((tag) => !(tag === 'vegetarian' && tags.includes('vegan')))
    .slice(0, limit)
    .map((tag) => BADGES[tag]);
}

export function trackByTag(_index: number, badge: TagBadge): string {
  return badge.tag;
}
