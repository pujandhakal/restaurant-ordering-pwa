import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { CartStore } from '@domain/state/cart.store';

/** Checkout needs something to check out: an empty cart is sent back to the cart page. */
export const cartNotEmptyGuard: CanActivateFn = () =>
  inject(CartStore).currentState.lines.length > 0 || inject(Router).createUrlTree(['/cart']);
