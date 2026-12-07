import { provideLocationMocks } from '@angular/common/testing';
import { Component } from '@angular/core';
import { discardPeriodicTasks, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { CLOCK } from '@core/config/platform.tokens';
import { NotificationAction, NotificationService } from '@core/services/notification.service';
import { BROWSER_STORAGE } from '@core/services/storage.service';
import { Catalog } from '@domain/models';
import { MenuRepository } from '@domain/repositories/menu.repository';
import { CartStore } from '@domain/state/cart.store';
import { MenuStore } from '@domain/state/menu.store';
import { OrderStore } from '@domain/state/order.store';
import { OrderPlacementError } from '@domain/utils/order-validation';
import { makeCatalog, TEST_ITEMS } from '@testing/catalog.fixture';
import { FakeStorage } from '@testing/fake-storage';
import { Subject, throwError } from 'rxjs';

import { CHECKOUT_ROUTES } from '../../checkout.routes';
import { CHECKOUT_DRAFT_KEY } from '../../forms/checkout-progress';

@Component({ standalone: true, template: 'elsewhere' })
class StubComponent {}

const [margherita, pepperoni, lemonade] = TEST_ITEMS;
const DRAFT_KEY = `roa:v1:${CHECKOUT_DRAFT_KEY}`;
/** Monday 7 December 2026: the test restaurant is open on Mondays 11:00–22:00. */
const monday = (hours: number, minutes = 0): Date => new Date(2026, 11, 7, hours, minutes);

describe('CheckoutPageComponent', () => {
  let harness: RouterTestingHarness;
  let catalog$: Subject<Catalog>;
  let storage: FakeStorage;
  let now: Date;
  let cart: CartStore;
  let notifications: jasmine.SpyObj<NotificationService>;
  const el = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const query = <T extends HTMLElement = HTMLElement>(testId: string): T | null =>
    el().querySelector<T>(`[data-testid="${testId}"]`);
  const url = (): string => TestBed.inject(Router).url;
  const text = (testId: string): string =>
    query(testId)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

  beforeEach(fakeAsync(() => {
    catalog$ = new Subject<Catalog>();
    storage = new FakeStorage();
    now = monday(12, 30);
    notifications = jasmine.createSpyObj<NotificationService>('NotificationService', [
      'error',
      'info',
      'success',
    ]);
    TestBed.configureTestingModule({
      providers: [
        provideLocationMocks(),
        provideRouter([
          { path: 'checkout', children: CHECKOUT_ROUTES },
          { path: 'orders/:id', component: StubComponent },
          { path: 'cart', component: StubComponent },
          { path: '**', component: StubComponent },
        ]),
        { provide: MenuRepository, useValue: { getCatalog: () => catalog$ } },
        { provide: BROWSER_STORAGE, useValue: storage },
        { provide: CLOCK, useValue: () => now },
        { provide: NotificationService, useValue: notifications },
      ],
    });
    cart = TestBed.inject(CartStore);
    RouterTestingHarness.create().then((h) => (harness = h));
    tick();
  }));

  function open(load = true, path = '/checkout'): void {
    TestBed.inject(MenuStore).load();
    if (load) {
      catalog$.next(makeCatalog());
    }
    void harness.navigateByUrl(path);
    tick();
    harness.detectChanges();
  }

  function type(testId: string, value: string): void {
    const input = query<HTMLInputElement>(testId);
    if (!input) {
      throw new Error(`No input ${testId}`);
    }
    input.value = value;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
    harness.detectChanges();
  }

  /** The main button: "Continue" or "Place order". */
  function submit(): void {
    query('checkout-submit-sticky')?.click();
    tick();
    harness.detectChanges();
  }

  function click(testId: string): void {
    query(testId)?.click();
    tick();
    harness.detectChanges();
  }

  /** Opens checkout and completes the first step. */
  function openFulfilment(): void {
    open();
    type('checkout-name', 'Sam Lee');
    type('checkout-phone', '+1 555 010 0199');
    submit();
  }

  function fillAddress(): void {
    type('checkout-street', '1 Way');
    type('checkout-area', 'Old Town');
    type('checkout-city', 'Testville');
  }

  function openReview(): void {
    openFulfilment();
    fillAddress();
    submit();
    submit();
  }

  function choosePickup(): void {
    click('checkout-fulfilment-pickup');
  }

  function chooseFirstSlot(): void {
    const select = query<HTMLSelectElement>('checkout-pickup-slot') as HTMLSelectElement;
    select.value = select.options[1].value;
    select.dispatchEvent(new Event('change'));
    harness.detectChanges();
  }

  it('should go through one page per step, up to a review of everything entered', fakeAsync(() => {
    const heading = (): string | undefined => el().querySelector('h2')?.textContent?.trim();
    cart.add(margherita, 2);
    open();
    expect(url()).toBe('/checkout/details');
    expect(heading()).toBe('Your details');
    expect(query('checkout-address')).toBeNull();
    expect(query('checkout-submit')?.textContent).toContain('Continue');

    type('checkout-name', 'Sam Lee');
    type('checkout-phone', '+1 555 010 0199');
    submit();
    expect(url()).toBe('/checkout/fulfilment');
    expect(heading()).toBe('Delivery or pickup');
    expect(query('checkout-name')).toBeNull();

    fillAddress();
    submit();
    expect(url()).toBe('/checkout/payment');
    expect(text('checkout-payment-method')).toContain('Cash on delivery');

    submit();
    expect(url()).toBe('/checkout/review');
    expect(text('review-details')).toContain('Sam Lee');
    expect(text('review-fulfilment')).toContain('1 Way');
    expect(text('review-payment')).toContain('Cash on delivery');
    expect(text('checkout-review-lines')).toContain('2 × Margherita $24.00');
    // 24.00 + 2.99 delivery + 1.92 tax.
    expect(text('summary-total')).toBe('$28.91');
    expect(query('checkout-submit')?.textContent).toContain('Place order');
    discardPeriodicTasks();
  }));

  it('should not leave a step with errors, and should point to the first problem', fakeAsync(() => {
    cart.add(margherita);
    open();

    submit();

    expect(url()).toBe('/checkout/details');
    expect(text('fullName-error')).toBe('Enter your name.');
    expect(document.activeElement).toBe(query('checkout-name'));
    expect(query('checkout-name')?.getAttribute('aria-invalid')).toBe('true');
    expect(text('checkout-error-announcement')).toBe('2 fields need attention.');
  }));

  it('should not show errors on a step the customer has only just opened', fakeAsync(() => {
    cart.add(margherita);
    open();
    submit(); // errors on the first step
    type('checkout-name', 'Sam Lee');
    type('checkout-phone', '+1 555 010 0199');
    submit();

    expect(url()).toBe('/checkout/fulfilment');
    expect(text('street-error')).toBe('');
    expect(text('checkout-error-announcement')).toBe('');
    discardPeriodicTasks();
  }));

  it('should send a direct visit to the first incomplete step', fakeAsync(() => {
    cart.add(margherita);
    open(true, '/checkout/review');

    expect(url()).toBe('/checkout/details');
  }));

  it('should keep the customer on their step after a reload', fakeAsync(() => {
    cart.add(margherita);
    openReview();
    void harness.navigateByUrl('/cart');
    tick();

    open(true, '/checkout/review');

    expect(url()).toBe('/checkout/review');
    expect(text('review-details')).toContain('Sam Lee');
    discardPeriodicTasks();
  }));

  it('should not treat other addresses under /checkout as a step', fakeAsync(() => {
    cart.add(margherita);
    open(true, '/checkout/nope');

    expect(el().textContent).toBe('elsewhere');
  }));

  it('should reopen visited steps from the step indicator, not the ones ahead', fakeAsync(() => {
    cart.add(pepperoni);
    openFulfilment();
    const step = (id: string): HTMLButtonElement =>
      query<HTMLButtonElement>(`checkout-step-${id}`) as HTMLButtonElement;

    expect(step('fulfilment').getAttribute('aria-current')).toBe('step');
    expect(step('details').textContent).toContain('(complete)');
    expect(step('payment').disabled).toBeTrue();

    click('checkout-step-details');

    expect(url()).toBe('/checkout/details');
    expect(query<HTMLInputElement>('checkout-name')?.value).toBe('Sam Lee');
    expect(step('fulfilment').disabled).toBeFalse();
    discardPeriodicTasks();
  }));

  it('should return to the review after editing an answer there', fakeAsync(() => {
    cart.add(pepperoni);
    openReview();

    click('review-edit-details');
    expect(url()).toBe('/checkout/details');
    expect(query('checkout-submit')?.textContent).toContain('Save and review');
    type('checkout-name', 'Alex Kim');
    submit();

    expect(url()).toBe('/checkout/review');
    expect(text('review-details')).toContain('Alex Kim');
    discardPeriodicTasks();
  }));

  it('should go back one step at a time, and from the first step to the cart', fakeAsync(() => {
    cart.add(pepperoni);
    openReview();
    click('review-edit-details');
    submit(); // back on the review, with "details" last in the history

    const visited = ['payment', 'fulfilment', 'details'].map(() => {
      click('checkout-back');
      return url();
    });
    expect(visited).toEqual(['/checkout/payment', '/checkout/fulfilment', '/checkout/details']);

    click('checkout-back');
    expect(url()).toBe('/cart');
    discardPeriodicTasks();
  }));

  it('should return to the review when going back from an edit', fakeAsync(() => {
    cart.add(pepperoni);
    openReview();
    click('review-edit-fulfilment');
    expect(url()).toBe('/checkout/fulfilment');

    click('checkout-back');

    expect(url()).toBe('/checkout/review');
    discardPeriodicTasks();
  }));

  it('should show an error after leaving a field, not while typing', fakeAsync(() => {
    cart.add(margherita);
    open();
    const phone = query<HTMLInputElement>('checkout-phone') as HTMLInputElement;

    phone.value = '12';
    phone.dispatchEvent(new Event('input'));
    harness.detectChanges();
    expect(text('phone-error')).toBe('');

    phone.dispatchEvent(new Event('blur'));
    harness.detectChanges();
    expect(text('phone-error')).toContain('Enter a valid phone number');
    expect(text('fullName-error')).toBe('');
    discardPeriodicTasks(); // pending draft save
  }));

  it('should switch to pickup: no address, no delivery fee, pay at pickup', fakeAsync(() => {
    cart.add(margherita, 2);
    openFulfilment();
    expect(text('checkout-step-fulfilment')).toContain('Delivery');

    choosePickup();

    expect(cart.currentState.fulfilmentType).toBe('pickup');
    expect(query('checkout-address')).toBeNull();
    expect(query('checkout-pickup')).not.toBeNull();
    expect(text('summary-delivery')).toBe('No fee');
    expect(text('summary-total')).toBe('$25.92');
    expect(text('checkout-step-fulfilment')).toContain('Pickup');

    submit();
    expect(text('checkout-payment-method')).toContain('Pay at pickup');
    submit();
    expect(text('review-fulfilment')).toContain('As soon as possible');
    discardPeriodicTasks(); // pending draft save
  }));

  it('should group each set of radios by name (arrow keys move between them)', fakeAsync(() => {
    cart.add(margherita, 2);
    openFulfilment();
    choosePickup();

    const names = Array.from(
      el().querySelectorAll<HTMLInputElement>('input[type="radio"]'),
      (radio) => radio.name,
    );
    expect(names).toEqual(['fulfilmentType', 'fulfilmentType', 'when', 'when']);
    discardPeriodicTasks();
  }));

  it('should place a delivery order once and go to the confirmation', fakeAsync(() => {
    cart.add(pepperoni);
    openReview();

    submit();
    submit(); // double tap
    expect((query('checkout-submit-sticky') as HTMLButtonElement).disabled).toBeTrue();
    tick(800);

    const orders = TestBed.inject(OrderStore);
    expect(url()).toMatch(/^\/orders\/ORD-[A-Z0-9]{6}$/);
    const order = orders.getOrder(url().split('/')[2]);
    expect(order?.customer.fullName).toBe('Sam Lee');
    expect(order?.paymentMethod).toBe('cash-on-delivery');
    expect(cart.currentState.lines).toEqual([]);
    expect(storage.getItem(DRAFT_KEY)).toBeNull();
    let count = 0;
    orders.orders$.subscribe((list) => (count = list.length));
    expect(count).toBe(1);
  }));

  it('should keep a draft and restore it', fakeAsync(() => {
    cart.add(pepperoni);
    open();
    type('checkout-name', 'Sam Lee');
    tick(400);

    expect(JSON.parse(storage.getItem(DRAFT_KEY) ?? '{}').customer.fullName).toBe('Sam Lee');

    void harness.navigateByUrl('/cart');
    tick();
    void harness.navigateByUrl('/checkout');
    tick();
    harness.detectChanges();
    expect(query<HTMLInputElement>('checkout-name')?.value).toBe('Sam Lee');
  }));

  it('should offer scheduled pickup times and send the chosen one', fakeAsync(() => {
    now = monday(8); // closed until 11:00
    cart.add(pepperoni);
    openFulfilment();
    choosePickup();

    expect(query<HTMLInputElement>('checkout-pickup-asap')?.disabled).toBeTrue();
    expect(query<HTMLInputElement>('checkout-pickup-scheduled')?.checked).toBeTrue();
    const select = query<HTMLSelectElement>('checkout-pickup-slot') as HTMLSelectElement;
    expect(select.options[1].textContent?.trim()).toBe('Today, 11:30 AM'); // 11:00 + 20 min lead, on the 15-min grid

    submit();
    expect(text('pickupSlot-error')).toBe('Choose a pickup time.');
    chooseFirstSlot();
    submit();
    submit();
    expect(text('review-fulfilment')).toContain('Mon, Dec 7, 11:30 AM');
    submit();
    tick(800);

    const id = url().split('/')[2];
    expect(TestBed.inject(OrderStore).getOrder(id)?.fulfilment).toEqual({
      type: 'pickup',
      pickupAt: monday(11, 30).toISOString(),
    });
  }));

  it('should say when no pickup times are left', fakeAsync(() => {
    now = monday(23); // closed, and the test restaurant only opens on Mondays
    cart.add(pepperoni);
    openFulfilment();
    choosePickup();

    expect(query('checkout-no-slots')).not.toBeNull();
    discardPeriodicTasks(); // pending draft save
  }));

  it('should ask for another pickup time when the chosen one has passed', fakeAsync(() => {
    now = monday(8);
    cart.add(pepperoni);
    openFulfilment();
    choosePickup();
    chooseFirstSlot(); // 11:30
    submit();
    submit();
    expect(url()).toBe('/checkout/review');

    now = monday(12);
    submit();
    tick(800);
    harness.detectChanges();

    expect(url()).toBe('/checkout/fulfilment');
    expect(text('pickupSlot-error')).toBe('Choose a pickup time.');
    expect(notifications.error.calls.mostRecent().args[1]).toContain('pickup time has passed');
    discardPeriodicTasks();
  }));

  it('should explain a rejected order without offering a pointless retry', fakeAsync(() => {
    cart.add(pepperoni);
    openReview();
    spyOn(TestBed.inject(OrderStore), 'placeOrder').and.returnValue(
      throwError(() => new OrderPlacementError('ITEM_UNAVAILABLE')),
    );
    submit();

    expect(notifications.error).toHaveBeenCalledWith(
      "We couldn't place your order",
      'Something in your cart is no longer available. Please review your cart.',
      undefined,
    );
    expect(url()).toBe('/checkout/review');
    discardPeriodicTasks(); // pending draft save
  }));

  it('should offer a retry after an unexpected failure', fakeAsync(() => {
    cart.add(pepperoni);
    openReview();
    const place = spyOn(TestBed.inject(OrderStore), 'placeOrder').and.returnValue(
      throwError(() => new Error('boom')),
    );
    submit();

    const action = notifications.error.calls.mostRecent().args[2] as NotificationAction;
    expect(action.label).toBe('Try again');
    action.run();
    expect(place).toHaveBeenCalledTimes(2);
    discardPeriodicTasks(); // pending draft save
  }));

  it('should block orders below the minimum', fakeAsync(() => {
    cart.add(lemonade);
    open();

    expect(text('checkout-minimum')).toContain('The minimum order is $10.00');
    expect((query('checkout-submit') as HTMLButtonElement).disabled).toBeTrue();
  }));

  it('should show loading and error states', fakeAsync(() => {
    cart.add(pepperoni);
    open(false);
    expect(query('checkout-loading')).not.toBeNull();

    catalog$.error(new Error('offline'));
    harness.detectChanges();
    expect(query('checkout-error')).not.toBeNull();
    discardPeriodicTasks();
  }));
});
