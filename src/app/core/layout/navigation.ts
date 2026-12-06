import { IsActiveMatchOptions } from '@angular/router';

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
  /** Also listed as a text link in the desktop top bar. */
  readonly inTopBar: boolean;
  /** A tab of the phone and tablet bottom nav (kept to four, so each tab stays easy to hit). */
  readonly inBottomNav: boolean;
  /** In-page anchor on `path`, e.g. `visit` for `/#visit`. */
  readonly fragment?: string;
  readonly testId: string;
  /**
   * routerLinkActive options. Fragments count, so "Home" (`/`) and "Visit" (`/#visit`) are not
   * both highlighted.
   */
  readonly activeOptions: IsActiveMatchOptions;
}

type NavItemDefinition = Omit<NavItem, 'activeOptions'>;

function withActiveOptions(item: NavItemDefinition): NavItem {
  return {
    ...item,
    activeOptions: {
      paths: item.exact ? 'exact' : 'subset',
      queryParams: 'ignored',
      matrixParams: 'ignored',
      fragment: item.exact ? 'exact' : 'ignored',
    },
  };
}

export const PRIMARY_NAV: readonly NavItem[] = (
  [
    {
      label: 'Home',
      path: '/',
      icon: 'pi-th-large',
      exact: true,
      showsCartCount: false,
      inTopBar: true,
      inBottomNav: true,
      testId: 'nav-home',
    },
    {
      label: 'Menu',
      path: '/menu',
      icon: 'pi-book',
      exact: false,
      showsCartCount: false,
      inTopBar: true,
      inBottomNav: true,
      testId: 'nav-menu',
    },
    {
      label: 'Cart',
      path: '/cart',
      icon: 'pi-shopping-bag',
      exact: false,
      showsCartCount: true,
      inTopBar: false,
      inBottomNav: true,
      testId: 'nav-cart',
    },
    {
      label: 'Orders',
      path: '/orders',
      icon: 'pi-history',
      exact: false,
      showsCartCount: false,
      // The desktop top bar has a "Your orders" button instead.
      inTopBar: false,
      inBottomNav: true,
      testId: 'nav-orders',
    },
    {
      label: 'Visit',
      path: '/',
      fragment: 'visit',
      icon: 'pi-map-marker',
      exact: true,
      showsCartCount: false,
      inTopBar: true,
      inBottomNav: false,
      testId: 'nav-visit',
    },
  ] satisfies readonly NavItemDefinition[]
).map(withActiveOptions);

/** Badge text for a cart quantity (caps very large numbers so the badge keeps its size). */
export function formatBadgeCount(count: number): string {
  return count > 99 ? '99+' : String(count);
}

export function trackByPath(_index: number, item: NavItem): string {
  return item.fragment ? `${item.path}#${item.fragment}` : item.path;
}
