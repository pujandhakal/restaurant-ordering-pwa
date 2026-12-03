import { formatBadgeCount, PRIMARY_NAV, trackByPath } from './navigation';

describe('navigation', () => {
  it('should cap the badge count at 99+', () => {
    expect(formatBadgeCount(1)).toBe('1');
    expect(formatBadgeCount(99)).toBe('99');
    expect(formatBadgeCount(100)).toBe('99+');
  });

  it('should expose Home, Menu and Cart, with only Cart showing a count', () => {
    expect(PRIMARY_NAV.map((i) => i.label)).toEqual(['Home', 'Menu', 'Cart']);
    expect(PRIMARY_NAV.filter((i) => i.showsCartCount).map((i) => i.path)).toEqual(['/cart']);
  });

  it('should track items by path', () => {
    expect(trackByPath(0, PRIMARY_NAV[1])).toBe('/menu');
  });
});
