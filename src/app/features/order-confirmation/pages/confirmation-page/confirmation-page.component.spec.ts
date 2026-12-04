import { provideLocationMocks } from '@angular/common/testing';
import { Component } from '@angular/core';
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { NotificationService } from '@core/services/notification.service';
import { BROWSER_STORAGE } from '@core/services/storage.service';
import { Catalog, Order } from '@domain/models';
import { MenuRepository } from '@domain/repositories/menu.repository';
import { CartStore } from '@domain/state/cart.store';
import { MenuStore } from '@domain/state/menu.store';
import { ORDERS_STORAGE_KEY } from '@domain/state/order.store';
import { makeCatalog } from '@testing/catalog.fixture';
import { FakeStorage } from '@testing/fake-storage';
import { makeOrder } from '@testing/order.fixture';
import { Subject } from 'rxjs';

import { ConfirmationPageComponent } from './confirmation-page.component';

@Component({ standalone: true, template: 'elsewhere' })
class StubComponent {}

/** Monday 7 December 2026: the test restaurant is open on Mondays 11:00–22:00. */
const monday = (hours: number, minutes = 0): Date => new Date(2026, 11, 7, hours, minutes);

describe('ConfirmationPageComponent', () => {
  let harness: RouterTestingHarness;
  let catalog$: Subject<Catalog>;
  let notifications: jasmine.SpyObj<NotificationService>;
  const el = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const query = (testId: string): HTMLElement | null =>
    el().querySelector<HTMLElement>(`[data-testid="${testId}"]`);
  const text = (testId: string): string =>
    query(testId)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

  function open(order: Order, loadMenu = true): void {
    const storage = new FakeStorage();
    storage.setItem(`roa:v1:${ORDERS_STORAGE_KEY}`, JSON.stringify([order]));
    catalog$ = new Subject<Catalog>();
    notifications = jasmine.createSpyObj<NotificationService>('NotificationService', [
      'success',
      'warn',
      'info',
    ]);
    TestBed.configureTestingModule({
      providers: [
        provideNoopAnimations(),
        provideLocationMocks(),
        provideRouter([
          { path: 'orders/:orderId', component: ConfirmationPageComponent },
          { path: 'orders', component: StubComponent },
          { path: 'cart', component: StubComponent },
        ]),
        { provide: MenuRepository, useValue: { getCatalog: () => catalog$ } },
        { provide: BROWSER_STORAGE, useValue: storage },
        { provide: NotificationService, useValue: notifications },
      ],
    });
    RouterTestingHarness.create().then((h) => (harness = h));
    tick();
    TestBed.inject(MenuStore).load();
    if (loadMenu) {
      catalog$.next(makeCatalog());
    }
    void harness.navigateByUrl(`/orders/${order.id}`);
    tick();
    harness.detectChanges();
  }

  it('should confirm a delivery order with its number, arrival window and details', fakeAsync(() => {
    open(makeOrder(monday(12)));

    expect(el().querySelector('h1')?.textContent).toContain('Thank you, Sam!');
    expect(text('order-number')).toBe('ORD-7K3F9Q');
    expect(text('order-eta')).toBe('Arriving between 12:30 PM and 12:40 PM');
    expect(text('order-fulfilment')).toContain('12 Ember Lane');
    expect(text('order-fulfilment')).toContain('Near the bakery');
    expect(text('order-fulfilment')).toContain('“Ring twice”');
    expect(text('order-contact')).toContain('sam@example.com');
    expect(text('order-payment')).toContain('Cash on delivery');
    const lines = Array.from(el().querySelectorAll('[data-testid="order-lines"] li')).map((li) =>
      li.textContent?.replace(/\s+/g, ''),
    );
    expect(lines).toEqual(['2×MargheritaExtrabasil$24.00', '1×Pepperoni$15.00']);
    expect(text('summary-delivery')).toContain('Free');
    expect(text('summary-total')).toContain('$42.12');
  }));

  it('should show the snapshot prices, not the current menu prices', fakeAsync(() => {
    open(makeOrder(monday(12)), false);

    expect(text('order-number')).toBe('ORD-7K3F9Q');
    expect(text('summary-total')).toContain('$42.12');
    expect(text('order-eta')).toBe('Arriving between 12:30 PM and 12:40 PM');
  }));

  it('should show the pickup time and the restaurant for a scheduled pickup', fakeAsync(() => {
    open(
      makeOrder(monday(12), {
        fulfilment: { type: 'pickup', pickupAt: monday(18, 15).toISOString() },
        paymentMethod: 'pay-at-pickup',
        estimatedMinutes: { min: 15, max: 20 },
      }),
    );

    expect(text('order-eta')).toBe('Ready for pickup at 6:15 PM');
    expect(text('order-fulfilment')).toBe('Test Kitchen 1 Test Way, Testville');
    expect(text('order-payment')).toContain('Pay at pickup');
  }));

  it('should count from the next opening for an ASAP order placed while closed', fakeAsync(() => {
    // Placed on Sunday evening; the test restaurant next opens on Monday at 11:00.
    open(
      makeOrder(new Date(2026, 11, 6, 21, 0), {
        fulfilment: { type: 'pickup', pickupAt: null },
        paymentMethod: 'pay-at-pickup',
        estimatedMinutes: { min: 15, max: 20 },
      }),
    );

    expect(text('order-eta')).toBe('Ready for pickup between 11:15 AM and 11:20 AM on Monday');
  }));

  it('should put the available dishes back in the cart for "Order again"', fakeAsync(() => {
    open(
      makeOrder(monday(12), {
        lines: [
          ...makeOrder(monday(12)).lines,
          {
            itemId: 'item-gone',
            name: 'Old special',
            unitPriceMinor: 900,
            quantity: 1,
            note: '',
            lineTotalMinor: 900,
          },
        ],
      }),
    );

    query('order-again')?.click();
    tick();

    const lines = TestBed.inject(CartStore).currentState.lines;
    expect(lines.map((line) => [line.itemId, line.quantity, line.note])).toEqual([
      ['item-1', 2, 'Extra basil'],
      ['item-2', 1, ''],
    ]);
    expect(notifications.success).toHaveBeenCalledWith(
      'Added to cart',
      '2 of 3 dishes. The others are no longer available.',
    );
    expect(TestBed.inject(Router).url).toBe('/cart');
  }));

  it('should say when none of the dishes can be ordered again', fakeAsync(() => {
    open(
      makeOrder(monday(12), { lines: [{ ...makeOrder(monday(12)).lines[0], itemId: 'item-4' }] }),
    );

    query('order-again')?.click();
    tick();

    expect(TestBed.inject(CartStore).currentState.lines).toEqual([]);
    expect(notifications.warn).toHaveBeenCalledWith(
      'Nothing to add',
      'These dishes are no longer available.',
    );
    expect(TestBed.inject(Router).url).toBe('/orders/ORD-7K3F9Q');
  }));

  it('should copy the order number', fakeAsync(() => {
    const write = spyOn(navigator.clipboard, 'writeText').and.resolveTo();
    open(makeOrder(monday(12)));

    query('order-copy')?.click();
    tick();

    expect(write).toHaveBeenCalledWith('ORD-7K3F9Q');
    expect(notifications.success).toHaveBeenCalledWith('Order number copied', 'ORD-7K3F9Q');
  }));
});
