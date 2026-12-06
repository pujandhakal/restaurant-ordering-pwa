import { formatBadgeCount, PRIMARY_NAV, trackByPath } from './navigation';

describe('navigation', () => {
  it('should cap the badge count at 99+', () => {
    expect(formatBadgeCount(1)).toBe('1');
    expect(formatBadgeCount(99)).toBe('99');
    expect(formatBadgeCount(100)).toBe('99+');
  });

  it('should expose five destinations, four of them bottom-nav tabs, only Cart with a count', () => {
    expect(PRIMARY_NAV.map((i) => i.label)).toEqual(['Home', 'Menu', 'Cart', 'Orders', 'Visit']);
    expect(PRIMARY_NAV.filter((i) => i.inBottomNav).map((i) => i.label)).toEqual([
      'Home',
      'Menu',
      'Cart',
      'Orders',
    ]);
    expect(PRIMARY_NAV.filter((i) => i.showsCartCount).map((i) => i.path)).toEqual(['/cart']);
  });

  it('should track items by path and fragment', () => {
    expect(trackByPath(0, PRIMARY_NAV[1])).toBe('/menu');
    expect(trackByPath(0, PRIMARY_NAV[4])).toBe('/#visit');
  });

  it('should only match Home and Visit on their own fragment', () => {
    expect(PRIMARY_NAV[0].activeOptions.fragment).toBe('exact');
    expect(PRIMARY_NAV[4].activeOptions.fragment).toBe('exact');
    expect(PRIMARY_NAV[1].activeOptions.paths).toBe('subset');
  });
});
