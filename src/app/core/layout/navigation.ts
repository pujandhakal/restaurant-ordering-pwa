/** A primary navigation destination, shared by the top bar (desktop) and bottom nav (mobile). */
export interface NavItem {
  readonly label: string;
  readonly path: string;
  /** PrimeIcons class, e.g. `pi-home`. */
  readonly icon: string;
  /** Match the URL exactly (needed for `/`, which prefixes every route). */
  readonly exact: boolean;
  /** Shows the cart quantity badge. */
  readonly showsCartCount: boolean;
  readonly testId: string;
}

export const PRIMARY_NAV: readonly NavItem[] = [
  {
    label: 'Home',
    path: '/',
    icon: 'pi-home',
    exact: true,
    showsCartCount: false,
    testId: 'nav-home',
  },
  {
    label: 'Menu',
    path: '/menu',
    icon: 'pi-book',
    exact: false,
    showsCartCount: false,
    testId: 'nav-menu',
  },
  {
    label: 'Cart',
    path: '/cart',
    icon: 'pi-shopping-bag',
    exact: false,
    showsCartCount: true,
    testId: 'nav-cart',
  },
];

/** Badge text for a cart quantity (caps very large numbers so the badge keeps its size). */
export function formatBadgeCount(count: number): string {
  return count > 99 ? '99+' : String(count);
}

export function trackByPath(_index: number, item: NavItem): string {
  return item.path;
}
