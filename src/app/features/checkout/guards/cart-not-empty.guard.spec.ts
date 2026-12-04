import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { BROWSER_STORAGE } from '@core/services/storage.service';
import { MenuRepository } from '@domain/repositories/menu.repository';
import { CartStore } from '@domain/state/cart.store';
import { TEST_ITEMS } from '@testing/catalog.fixture';
import { FakeStorage } from '@testing/fake-storage';
import { NEVER } from 'rxjs';

import { cartNotEmptyGuard } from './cart-not-empty.guard';

describe('cartNotEmptyGuard', () => {
  const run = (): boolean | UrlTree =>
    TestBed.runInInjectionContext(
      () =>
        cartNotEmptyGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot) as
          | boolean
          | UrlTree,
    );

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: BROWSER_STORAGE, useValue: new FakeStorage() },
        { provide: MenuRepository, useValue: { getCatalog: () => NEVER } },
      ],
    });
  });

  it('should send an empty cart back to the cart page', () => {
    const result = run();

    expect(result instanceof UrlTree).toBeTrue();
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/cart');
  });

  it('should allow checkout with items in the cart', () => {
    TestBed.inject(CartStore).add(TEST_ITEMS[0]);

    expect(run()).toBeTrue();
  });
});
