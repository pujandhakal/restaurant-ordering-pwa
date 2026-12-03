import { TEST_CATEGORIES, TEST_ITEMS } from '@testing/catalog.fixture';

import { filterMenuItems, normaliseSearchText } from './menu-search';

const names = (items: { name: string }[]): string[] => items.map((i) => i.name);

describe('menu search', () => {
  it('should normalise case and accents', () => {
    expect(normaliseSearchText('  Crème BRÛLÉE ')).toBe('creme brulee');
  });

  it('should return everything for an empty filter', () => {
    expect(
      filterMenuItems(TEST_ITEMS, TEST_CATEGORIES, { term: '', categorySlug: null }).length,
    ).toBe(TEST_ITEMS.length);
  });

  it('should filter by category slug', () => {
    const result = filterMenuItems(TEST_ITEMS, TEST_CATEGORIES, {
      term: '',
      categorySlug: 'drinks',
    });

    expect(names(result)).toEqual(['Crème Lemonade', 'Sold-out Soda']);
  });

  it('should return nothing for an unknown category', () => {
    expect(
      filterMenuItems(TEST_ITEMS, TEST_CATEGORIES, { term: '', categorySlug: 'nope' }),
    ).toEqual([]);
  });

  it('should match every word across name, description, tags and category, ignoring accents', () => {
    const search = (term: string): string[] =>
      names(filterMenuItems(TEST_ITEMS, TEST_CATEGORIES, { term, categorySlug: null }));

    expect(search('creme')).toEqual(['Crème Lemonade']);
    expect(search('mint lemonade')).toEqual(['Crème Lemonade']);
    expect(search('spicy')).toEqual(['Pepperoni']);
    expect(search('pizza basil')).toEqual(['Margherita', 'Pepperoni']);
    expect(search('pizza mint')).toEqual([]);
  });

  it('should combine search with a category', () => {
    const result = filterMenuItems(TEST_ITEMS, TEST_CATEGORIES, {
      term: 'soda',
      categorySlug: 'pizza',
    });

    expect(result).toEqual([]);
  });
});
