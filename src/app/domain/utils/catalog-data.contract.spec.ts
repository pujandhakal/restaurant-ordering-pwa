import { isCategory, isMenuItem, isRestaurant } from './model-guards';

/**
 * Contract test for the shipped mock data in src/assets/data (served by Karma from /assets).
 * Catches broken JSON edits before they reach users.
 */
describe('catalogue data contract (src/assets/data)', () => {
  async function load(file: string): Promise<unknown> {
    const response = await fetch(`/assets/data/${file}`);
    expect(response.ok).withContext(file).toBeTrue();
    return response.json();
  }

  it('should ship a valid restaurant, categories and menu items', async () => {
    const [restaurant, categories, items] = await Promise.all([
      load('restaurant.json'),
      load('categories.json'),
      load('menu-items.json'),
    ]);

    expect(isRestaurant(restaurant)).withContext('restaurant.json').toBeTrue();
    expect(Array.isArray(categories) && categories.every(isCategory))
      .withContext('categories.json')
      .toBeTrue();
    expect(Array.isArray(items) && items.every(isMenuItem))
      .withContext('menu-items.json')
      .toBeTrue();

    if (
      !Array.isArray(categories) ||
      !Array.isArray(items) ||
      !categories.every(isCategory) ||
      !items.every(isMenuItem)
    ) {
      return;
    }
    const categoryIds = new Set(categories.map((c) => c.id));
    expect(items.every((i) => categoryIds.has(i.categoryId)))
      .withContext('item categories exist')
      .toBeTrue();
    expect(new Set(items.map((i) => i.id)).size)
      .withContext('unique ids')
      .toBe(items.length);
    expect(new Set(items.map((i) => i.slug)).size)
      .withContext('unique slugs')
      .toBe(items.length);
    expect(new Set(categories.map((c) => c.slug)).size)
      .withContext('unique category slugs')
      .toBe(categories.length);
    expect(categories.every((c) => items.some((i) => i.categoryId === c.id)))
      .withContext('no empty categories')
      .toBeTrue();
  });
});
