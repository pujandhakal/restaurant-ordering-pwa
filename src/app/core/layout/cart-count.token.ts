import { InjectionToken } from '@angular/core';
import { Observable, of } from 'rxjs';

/**
 * Total quantity in the cart, for the navigation badge.
 * core/ cannot depend on domain/ (that would be a layer cycle), so the domain layer provides
 * this token from CartStore (see domain/domain.providers.ts). Defaults to 0.
 */
export const CART_ITEM_COUNT = new InjectionToken<Observable<number>>('CART_ITEM_COUNT', {
  providedIn: 'root',
  factory: () => of(0),
});
