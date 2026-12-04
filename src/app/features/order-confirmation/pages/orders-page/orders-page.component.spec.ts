import { provideLocationMocks } from '@angular/common/testing';
import { Component } from '@angular/core';
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { NotificationService } from '@core/services/notification.service';
import { BROWSER_STORAGE } from '@core/services/storage.service';
import { Order } from '@domain/models';
import { MenuRepository } from '@domain/repositories/menu.repository';
import { OrderStore, ORDERS_STORAGE_KEY } from '@domain/state/order.store';
import { FakeStorage } from '@testing/fake-storage';
import { makeOrder } from '@testing/order.fixture';
import { Confirmation, ConfirmationService } from 'primeng/api';
import { NEVER } from 'rxjs';

import { OrdersPageComponent } from './orders-page.component';

@Component({ standalone: true, template: 'elsewhere' })
class StubComponent {}

describe('OrdersPageComponent', () => {
  let harness: RouterTestingHarness;
  let notifications: jasmine.SpyObj<NotificationService>;
  const el = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const query = (testId: string): HTMLElement | null =>
    el().querySelector<HTMLElement>(`[data-testid="${testId}"]`);

  function open(orders: readonly Order[], url = '/orders'): void {
    const storage = new FakeStorage();
    storage.setItem(`roa:v1:${ORDERS_STORAGE_KEY}`, JSON.stringify(orders));
    notifications = jasmine.createSpyObj<NotificationService>('NotificationService', ['info']);
    TestBed.configureTestingModule({
      providers: [
        provideNoopAnimations(),
        provideLocationMocks(),
        provideRouter([
          { path: 'orders', component: OrdersPageComponent },
          { path: 'orders/:id', component: StubComponent },
        ]),
        { provide: MenuRepository, useValue: { getCatalog: () => NEVER } },
        { provide: BROWSER_STORAGE, useValue: storage },
        { provide: NotificationService, useValue: notifications },
      ],
    });
    RouterTestingHarness.create().then((h) => (harness = h));
    tick();
    void harness.navigateByUrl(url);
    tick();
    harness.detectChanges();
  }

  it('should invite a first order when there are none', fakeAsync(() => {
    open([]);

    expect(query('orders-empty')?.textContent).toContain('No orders yet');
    expect(query('orders-missing')).toBeNull();
  }));

  it('should list stored orders, newest first, linking to each confirmation', fakeAsync(() => {
    open([
      makeOrder(new Date(2026, 11, 7, 12), { id: 'ORD-NEWER2' }),
      makeOrder(new Date(2026, 11, 6, 12), {
        id: 'ORD-OLDER2',
        fulfilment: { type: 'pickup', pickupAt: null },
      }),
    ]);

    const links = Array.from(
      el().querySelectorAll<HTMLAnchorElement>('[data-testid="orders-list"] a'),
    );
    expect(links.map((a) => a.getAttribute('href'))).toEqual([
      '/orders/ORD-NEWER2',
      '/orders/ORD-OLDER2',
    ]);
    expect(links[0].textContent).toContain('Delivery · 3 items');
    expect(links[0].textContent).toContain('$42.12');
    expect(links[1].textContent).toContain('Pickup');
  }));

  it('should explain when a linked order is not on this device', fakeAsync(() => {
    open([], '/orders?missing=ORD-ZZZZZZ');

    expect(query('orders-missing')?.textContent).toContain("We couldn't find order ORD-ZZZZZZ");
  }));

  it('should clear the history after confirmation', fakeAsync(() => {
    open([makeOrder(new Date(2026, 11, 7, 12))]);
    const confirmation = harness.routeDebugElement?.injector.get(ConfirmationService);
    let request: Confirmation | undefined;
    spyOn(confirmation as ConfirmationService, 'confirm').and.callFake((c: Confirmation) => {
      request = c;
      return confirmation as ConfirmationService;
    });

    query('orders-clear')?.click();
    expect(request?.defaultFocus).toBe('reject');
    request?.accept?.();
    harness.detectChanges();

    expect(TestBed.inject(OrderStore).getOrder('ORD-7K3F9Q')).toBeNull();
    expect(query('orders-empty')).not.toBeNull();
    expect(notifications.info).toHaveBeenCalledWith('Order history cleared');
  }));
});
