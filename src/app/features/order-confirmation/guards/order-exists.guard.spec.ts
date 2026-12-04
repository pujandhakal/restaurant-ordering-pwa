import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  convertToParamMap,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { BROWSER_STORAGE } from '@core/services/storage.service';
import { MenuRepository } from '@domain/repositories/menu.repository';
import { OrderStore } from '@domain/state/order.store';
import { FakeStorage } from '@testing/fake-storage';
import { NEVER } from 'rxjs';

import { orderExistsGuard } from './order-exists.guard';

describe('orderExistsGuard', () => {
  const run = (orderId: string): boolean | UrlTree =>
    TestBed.runInInjectionContext(
      () =>
        orderExistsGuard(
          { paramMap: convertToParamMap({ orderId }) } as ActivatedRouteSnapshot,
          {} as RouterStateSnapshot,
        ) as boolean | UrlTree,
    );
  const url = (result: boolean | UrlTree): string =>
    TestBed.inject(Router).serializeUrl(result as UrlTree);

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: BROWSER_STORAGE, useValue: new FakeStorage() },
        { provide: MenuRepository, useValue: { getCatalog: () => NEVER } },
      ],
    });
  });

  it('should allow orders saved on this device', () => {
    spyOn(TestBed.inject(OrderStore), 'getOrder').and.returnValue({ id: 'ORD-7K3F9Q' } as never);

    expect(run('ORD-7K3F9Q')).toBeTrue();
  });

  it('should send unknown and malformed references to the order list', () => {
    expect(url(run('ORD-7K3F9Q'))).toBe('/orders?missing=ORD-7K3F9Q');
    expect(url(run('<script>alert(1)</script>-and-much-more'))).toBe(
      '/orders?missing=%3Cscript%3Ealert(1)%3C%2Fsc',
    );
  });
});
