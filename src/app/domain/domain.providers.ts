import { ENVIRONMENT_INITIALIZER, inject, Provider } from '@angular/core';
import { CART_ITEM_COUNT } from '@core/layout/cart-count.token';

import { JsonMenuRepository } from './repositories/json-menu.repository';
import { MenuRepository } from './repositories/menu.repository';
import { CartStore } from './state/cart.store';
import { MenuStore } from './state/menu.store';

/** Domain-layer providers. Register once, in `app.config.ts`. */
export function provideDomain(): Provider[] {
  return [
    // Swap this line for an HTTP implementation when a real backend exists.
    { provide: MenuRepository, useClass: JsonMenuRepository },
    // Feeds the navigation badge in core/layout without core depending on domain.
    { provide: CART_ITEM_COUNT, useFactory: () => inject(CartStore).totalQuantity$ },
    // Start loading the (small, service-worker-cached) catalogue at startup, without blocking bootstrap.
    { provide: ENVIRONMENT_INITIALIZER, multi: true, useValue: () => inject(MenuStore).load() },
  ];
}
