import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CART_ITEM_COUNT } from '@core/layout/cart-count.token';
import { BROWSER_STORAGE } from '@core/services/storage.service';
import { TEST_ITEMS } from '@testing/catalog.fixture';
import { FakeStorage } from '@testing/fake-storage';
import { firstValueFrom } from 'rxjs';

import { provideDomain } from './domain.providers';
import { JsonMenuRepository } from './repositories/json-menu.repository';
import { MenuRepository } from './repositories/menu.repository';
import { CartStore } from './state/cart.store';

describe('provideDomain', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ...provideDomain(),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: BROWSER_STORAGE, useValue: new FakeStorage() },
      ],
    });
  });

  it('should use the JSON catalogue and start loading it at startup', () => {
    expect(TestBed.inject(MenuRepository)).toEqual(jasmine.any(JsonMenuRepository));

    const http = TestBed.inject(HttpTestingController);
    expect(http.match(() => true).map((r) => r.request.url)).toEqual([
      'assets/data/restaurant.json',
      'assets/data/categories.json',
      'assets/data/menu-items.json',
    ]);
  });

  it('should feed the cart quantity to the navigation badge', async () => {
    TestBed.inject(CartStore).add(TEST_ITEMS[1], 3);

    expect(await firstValueFrom(TestBed.inject(CART_ITEM_COUNT))).toBe(3);
  });
});
