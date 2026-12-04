import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { OrderStore } from '@domain/state/order.store';
import { isOrderId } from '@domain/utils/order-id';

const MAX_REFERENCE_LENGTH = 20;

/**
 * Only orders saved on this device can be shown. Anything else goes to the order list, which
 * explains that the order was not found (the reference is passed along, shortened, for display).
 */
export const orderExistsGuard: CanActivateFn = (route) => {
  const id = route.paramMap.get('orderId') ?? '';
  if (isOrderId(id) && inject(OrderStore).getOrder(id)) {
    return true;
  }
  return inject(Router).createUrlTree(['/orders'], {
    queryParams: { missing: id.slice(0, MAX_REFERENCE_LENGTH) },
  });
};
