import { Routes } from '@angular/router';

import { cartNotEmptyGuard } from './guards/cart-not-empty.guard';
import {
  checkoutStepGuard,
  checkoutTitleResolver,
  isCheckoutStepUrl,
} from './guards/checkout-step.guard';
import { CheckoutPageComponent } from './pages/checkout-page/checkout-page.component';

/**
 * One page per step: details, fulfilment, payment, review. They share a single route, so the router
 * keeps the component (and the form in it) while the customer moves between steps.
 */
export const CHECKOUT_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'details' },
  {
    path: ':step',
    title: checkoutTitleResolver,
    data: { screenName: 'Checkout' }, // the same on every step
    canMatch: [isCheckoutStepUrl],
    canActivate: [cartNotEmptyGuard, checkoutStepGuard],
    component: CheckoutPageComponent,
  },
];
