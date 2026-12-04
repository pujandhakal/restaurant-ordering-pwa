import { toTagBadges, trackByTag } from './menu-item-tags';

describe('toTagBadges', () => {
  it('should order badges with dietary information first', () => {
    const badges = toTagBadges(['popular', 'spicy', 'gluten-free']);

    expect(badges.map((b) => b.label)).toEqual(['Gluten-free', 'Spicy', 'Popular']);
    expect(trackByTag(0, badges[0])).toBe('gluten-free');
  });

  it('should drop "Vegetarian" when the item is vegan', () => {
    expect(toTagBadges(['vegetarian', 'vegan']).map((b) => b.tag)).toEqual(['vegan']);
  });

  it('should respect the limit', () => {
    expect(toTagBadges(['vegan', 'spicy', 'new', 'popular'], 2).map((b) => b.tag)).toEqual([
      'vegan',
      'spicy',
    ]);
  });
});
