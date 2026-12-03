import { Catalog, Category, MenuItem, Restaurant } from '@domain/models';

/** Deterministic test data for domain and feature specs. */

export const TEST_RESTAURANT: Restaurant = {
  id: 'test-kitchen',
  name: 'Test Kitchen',
  tagline: 'Tested daily',
  description: 'A restaurant used in unit tests.',
  cuisine: 'Test food',
  address: { line1: '1 Test Way', city: 'Testville', region: 'TS', postalCode: '00000' },
  phone: '+1 555-0100',
  heroImage: { src: 'hero.svg', alt: '', width: 1200, height: 675 },
  openingHours: [{ day: 1, opens: '11:00', closes: '22:00' }],
  fees: {
    deliveryFeeMinor: 299,
    freeDeliveryThresholdMinor: 3500,
    minimumOrderMinor: 1000,
    taxRateBasisPoints: 800,
  },
  pickupMinutes: { min: 15, max: 20 },
  deliveryMinutes: { min: 30, max: 40 },
};

export const TEST_CATEGORIES: readonly Category[] = [
  { id: 'cat-a', slug: 'pizza', name: 'Pizza', description: '', icon: 'pi-sun', sortOrder: 1 },
  { id: 'cat-b', slug: 'drinks', name: 'Drinks', description: '', icon: 'pi-filter', sortOrder: 2 },
];

export function makeItem(overrides: Partial<MenuItem> = {}): MenuItem {
  return {
    id: 'item-1',
    slug: 'margherita',
    categoryId: 'cat-a',
    name: 'Margherita',
    description: 'Tomato, mozzarella and basil.',
    priceMinor: 1200,
    image: { src: 'pizza.svg', alt: '', width: 800, height: 600 },
    tags: ['vegetarian', 'popular'],
    isAvailable: true,
    calories: 800,
    ...overrides,
  };
}

export const TEST_ITEMS: readonly MenuItem[] = [
  makeItem(),
  makeItem({
    id: 'item-2',
    slug: 'pepperoni',
    name: 'Pepperoni',
    priceMinor: 1500,
    tags: ['spicy'],
  }),
  makeItem({
    id: 'item-3',
    slug: 'lemonade',
    categoryId: 'cat-b',
    name: 'Crème Lemonade',
    description: 'Fresh lemons and mint.',
    priceMinor: 400,
    tags: ['vegan', 'popular'],
  }),
  makeItem({
    id: 'item-4',
    slug: 'sold-out-soda',
    categoryId: 'cat-b',
    name: 'Sold-out Soda',
    isAvailable: false,
  }),
];

export function makeCatalog(items: readonly MenuItem[] = TEST_ITEMS): Catalog {
  return { restaurant: TEST_RESTAURANT, categories: TEST_CATEGORIES, items };
}
