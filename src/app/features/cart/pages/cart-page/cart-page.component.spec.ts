import { provideLocationMocks } from '@angular/common/testing';
import { Component } from '@angular/core';
import { fakeAsync, flush, TestBed, tick } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { NotificationAction, NotificationService } from '@core/services/notification.service';
import { BROWSER_STORAGE } from '@core/services/storage.service';
import { Catalog } from '@domain/models';
import { MenuRepository } from '@domain/repositories/menu.repository';
import { CartStore } from '@domain/state/cart.store';
import { MenuStore } from '@domain/state/menu.store';
import { makeCatalog, TEST_ITEMS } from '@testing/catalog.fixture';
import { FakeStorage } from '@testing/fake-storage';
import { Subject } from 'rxjs';

import { CartPageComponent } from './cart-page.component';

@Component({ standalone: true, template: 'checkout' })
class CheckoutStubComponent {}

const [margherita, pepperoni, lemonade] = TEST_ITEMS;

describe('CartPageComponent', () => {
  let harness: RouterTestingHarness;
  let catalog$: Subject<Catalog>;
  let cart: CartStore;
  let notifications: jasmine.SpyObj<NotificationService>;
  const el = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const query = (testId: string): HTMLElement | null =>
    el().querySelector(`[data-testid="${testId}"]`);
  const lineNames = (): string[] =>
    Array.from(el().querySelectorAll('app-cart-line h2')).map((h) => h.textContent?.trim() ?? '');

  beforeEach(fakeAsync(() => {
    catalog$ = new Subject<Catalog>();
    notifications = jasmine.createSpyObj<NotificationService>('NotificationService', ['info']);
    TestBed.configureTestingModule({
      providers: [
        provideNoopAnimations(),
        provideLocationMocks(),
        provideRouter([
          { path: 'cart', component: CartPageComponent },
          { path: 'checkout', component: CheckoutStubComponent },
        ]),
        { provide: MenuRepository, useValue: { getCatalog: () => catalog$ } },
        { provide: BROWSER_STORAGE, useValue: new FakeStorage() },
        { provide: NotificationService, useValue: notifications },
      ],
    });
    cart = TestBed.inject(CartStore);
    RouterTestingHarness.create().then((h) => (harness = h));
    tick();
  }));

  function open(load = true): void {
    TestBed.inject(MenuStore).load();
    if (load) {
      catalog$.next(makeCatalog());
    }
    void harness.navigateByUrl('/cart');
    tick();
    harness.detectChanges();
  }

  it('should show an empty state with a way back to the menu', fakeAsync(() => {
    open();

    expect(query('cart-empty')?.textContent).toContain('Your cart is empty');
    expect(query('cart-empty')?.querySelector('a')?.getAttribute('href')).toBe('/menu');
    expect(query('cart-footer')).toBeNull();
  }));

  it('should list lines with consistent totals', fakeAsync(() => {
    cart.add(margherita, 2);
    cart.add(pepperoni);
    open();

    expect(lineNames()).toEqual(['Margherita', 'Pepperoni']);
    expect(query('cart-count')?.textContent).toContain('3 items');
    // 2 × 12.00 + 15.00 = 39.00; free delivery from 35.00; tax 8% = 3.12.
    expect(query('summary-subtotal')?.textContent).toContain('$39.00');
    expect(query('summary-delivery')?.textContent).toContain('Free');
    expect(query('summary-total')?.textContent).toContain('$42.12');
    expect(query('cart-footer')?.textContent).toContain('$42.12');
    expect((query('cart-checkout') as HTMLButtonElement).disabled).toBeFalse();
  }));

  it('should update totals when a quantity changes', fakeAsync(() => {
    cart.add(margherita);
    open();

    el()
      .querySelector<HTMLButtonElement>('button[aria-label="Increase quantity of Margherita"]')
      ?.click();
    harness.detectChanges();

    expect(cart.currentState.lines[0].quantity).toBe(2);
    expect(query('summary-subtotal')?.textContent).toContain('$24.00');
  }));

  it('should block checkout below the minimum order and explain why', fakeAsync(() => {
    cart.add(lemonade); // 4.00, minimum is 10.00
    open();

    expect(query('cart-minimum')?.textContent).toContain('The minimum order is $10.00');
    expect(query('cart-minimum')?.textContent).toContain('Add $6.00 more');
    expect((query('cart-checkout') as HTMLButtonElement).disabled).toBeTrue();
    expect((query('cart-checkout-sticky') as HTMLButtonElement).disabled).toBeTrue();
    expect(query('cart-footer')?.textContent).toContain('$6.00 to minimum');
  }));

  it('should go to checkout', fakeAsync(() => {
    cart.add(pepperoni);
    open();

    query('cart-checkout-sticky')?.click();
    tick();

    expect(TestBed.inject(Router).url).toBe('/checkout');
  }));

  it('should remove a line, offer Undo and keep focus on the page', fakeAsync(() => {
    cart.add(margherita);
    cart.add(pepperoni, 2, 'extra hot');
    cart.add(lemonade);
    open();

    query('cart-line-pepperoni')
      ?.querySelector<HTMLButtonElement>('[data-testid="cart-line-remove"]')
      ?.click();
    harness.detectChanges();

    expect(lineNames()).toEqual(['Margherita', 'Crème Lemonade']);
    expect(document.activeElement).toBe(el().querySelector('h1'));
    const [summary, detail, action] = notifications.info.calls.mostRecent().args;
    expect([summary, detail]).toEqual(['Removed from cart', 'Pepperoni']);

    (action as NotificationAction).run();
    harness.detectChanges();
    expect(lineNames()).toEqual(['Margherita', 'Pepperoni', 'Crème Lemonade']);
    expect(cart.currentState.lines[1]).toEqual({
      itemId: 'item-2',
      quantity: 2,
      note: 'extra hot',
    });
  }));

  it('should clear the cart only after confirmation', fakeAsync(() => {
    cart.add(margherita);
    open();
    const dialogButton = (label: string): HTMLButtonElement | undefined =>
      Array.from(document.querySelectorAll<HTMLButtonElement>('.p-confirm-dialog button')).find(
        (b) => b.textContent?.includes(label),
      );

    query('cart-clear')?.click();
    harness.detectChanges();
    expect(document.querySelector('.p-confirm-dialog')?.textContent).toContain('Clear your cart?');
    dialogButton('Keep items')?.click();
    harness.detectChanges();
    flush();
    expect(cart.currentState.lines.length).toBe(1);

    query('cart-clear')?.click();
    harness.detectChanges();
    dialogButton('Clear cart')?.click();
    harness.detectChanges();
    flush();

    expect(cart.currentState.lines).toEqual([]);
    expect(query('cart-empty')).not.toBeNull();
    expect(notifications.info).toHaveBeenCalledWith('Your cart is empty');
  }));

  it('should show loading and error states while prices are unknown', fakeAsync(() => {
    cart.add(margherita);
    open(false);
    expect(query('cart-loading')?.getAttribute('aria-busy')).toBe('true');

    catalog$.error(new Error('offline'));
    harness.detectChanges();
    expect(query('cart-error')).not.toBeNull();

    catalog$ = new Subject<Catalog>();
    query('cart-retry')?.click();
    catalog$.next(makeCatalog());
    harness.detectChanges();
    expect(lineNames()).toEqual(['Margherita']);
  }));
});
