import { Routes } from '@angular/router';

import { cartNotEmptyGuard } from './guards/cart-not-empty.guard';

export const CHECKOUT_ROUTES: Routes = [
  {
    path: '',
    title: 'Checkout',
    canActivate: [cartNotEmptyGuard],
    loadComponent: () =>
      import('./pages/checkout-page/checkout-page.component').then((m) => m.CheckoutPageComponent),
  },
];
