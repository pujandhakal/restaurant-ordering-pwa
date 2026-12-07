import { Routes } from '@angular/router';
import { HOME_TITLE } from '@features/home/home.routes';

/**
 * Top-level routes. Each feature is lazy-loaded through its own `<feature>.routes.ts` (see
 * docs/ROADMAP.md §3.2). Feature route files import their pages statically, so opening a feature
 * costs one chunk request, not two (a route chunk, then a page chunk); the home page loads its
 * component directly for the same reason.
 */
export const APP_ROUTES: Routes = [
  {
    // The landing page loads its component directly (one round trip, not two): it is on the LCP path.
    path: '',
    pathMatch: 'full',
    title: HOME_TITLE,
    loadComponent: () =>
      import('@features/home/pages/home-page/home-page.component').then((m) => m.HomePageComponent),
  },
  {
    path: 'menu',
    loadChildren: () => import('@features/menu/menu.routes').then((m) => m.MENU_ROUTES),
  },
  {
    path: 'cart',
    loadChildren: () => import('@features/cart/cart.routes').then((m) => m.CART_ROUTES),
  },
  {
    path: 'checkout',
    loadChildren: () => import('@features/checkout/checkout.routes').then((m) => m.CHECKOUT_ROUTES),
  },
  {
    path: 'orders',
    loadChildren: () =>
      import('@features/order-confirmation/order-confirmation.routes').then((m) => m.ORDER_ROUTES),
  },
  {
    path: 'info',
    title: 'Restaurant info',
    loadComponent: () =>
      import('@features/home/pages/info-page/info-page.component').then((m) => m.InfoPageComponent),
  },
  {
    path: 'credits',
    loadChildren: () => import('@features/credits/credits.routes').then((m) => m.CREDITS_ROUTES),
  },
  {
    path: '**',
    loadChildren: () =>
      import('@features/not-found/not-found.routes').then((m) => m.NOT_FOUND_ROUTES),
  },
];
