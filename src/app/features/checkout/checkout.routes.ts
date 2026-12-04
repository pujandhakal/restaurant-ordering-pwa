import { Routes } from '@angular/router';

import { cartNotEmptyGuard } from './guards/cart-not-empty.guard';
import { CheckoutPageComponent } from './pages/checkout-page/checkout-page.component';

export const CHECKOUT_ROUTES: Routes = [
  {
    path: '',
    title: 'Checkout',
    canActivate: [cartNotEmptyGuard],
    component: CheckoutPageComponent,
  },
];
