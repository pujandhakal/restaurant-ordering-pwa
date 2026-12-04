import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { APP_CONFIG, DEFAULT_APP_CONFIG } from '@core/config/app-config';
import { CLOCK, RANDOM_SOURCE } from '@core/config/platform.tokens';
import { BROWSER_STORAGE } from '@core/services/storage.service';
import { makeCatalog, TEST_ITEMS } from '@testing/catalog.fixture';
import { FakeStorage } from '@testing/fake-storage';
import { of } from 'rxjs';

import { CheckoutDetails, Order } from '../models';
import { MenuRepository } from '../repositories/menu.repository';
import { OrderPlacementError } from '../utils/order-validation';
import { CartStore } from './cart.store';
import { MenuStore } from './menu.store';
import { ORDERS_STORAGE_KEY, OrderStore } from './order.store';

const NOW = new Date('2026-12-03T12:00:00.000Z');
const KEY = `roa:v1:${ORDERS_STORAGE_KEY}`;
const [margherita, pepperoni] = TEST_ITEMS;

const DELIVERY: CheckoutDetails = {
  customer: { fullName: '  Sam Lee ', phone: ' 555-0100 ', email: ' Sam@Example.COM ' },
  fulfilment: {
    type: 'delivery',
    address: {
      street: ' 1 Way ',
      area: 'Old Town',
      city: 'Testville',
      landmark: '',
      instructions: ' Ring twice ',
    },
  },
  paymentMethod: 'cash-on-delivery',
};
const PICKUP: CheckoutDetails = {
  ...DELIVERY,
  fulfilment: { type: 'pickup', pickupAt: null },
  paymentMethod: 'pay-at-pickup',
};

describe('OrderStore', () => {
  let storage: FakeStorage;
  let randomBytes: number[][];
  let cart: CartStore;
  let store: OrderStore;

  function setup(
    options: { loadMenu?: boolean; stored?: unknown; maxStoredOrders?: number } = {},
  ): void {
    storage = new FakeStorage();
    if (options.stored !== undefined) {
      storage.setItem(KEY, JSON.stringify(options.stored));
    }
    TestBed.configureTestingModule({
      providers: [
        { provide: BROWSER_STORAGE, useValue: storage },
        { provide: MenuRepository, useValue: { getCatalog: () => of(makeCatalog()) } },
        { provide: CLOCK, useValue: () => NOW },
        {
          // One preset byte sequence per call; falls back to a fixed sequence ("ORD-234567").
          provide: RANDOM_SOURCE,
          useValue: (bytes: Uint8Array) => {
            const next = randomBytes.shift() ?? [0, 1, 2, 3, 4, 5];
            return bytes.map((_, i) => next[i] ?? 0);
          },
        },
        {
          provide: APP_CONFIG,
          useValue: {
            ...DEFAULT_APP_CONFIG,
            orderPlacementDelayMs: 800,
            maxStoredOrders: options.maxStoredOrders ?? 10,
          },
        },
      ],
    });
    if (options.loadMenu !== false) {
      TestBed.inject(MenuStore).load();
    }
    cart = TestBed.inject(CartStore);
    store = TestBed.inject(OrderStore);
  }

  beforeEach(() => {
    randomBytes = [];
  });

  function place(details: CheckoutDetails = DELIVERY): { order?: Order; error?: unknown } {
    const result: { order?: Order; error?: unknown } = {};
    store
      .placeOrder(details)
      .subscribe({ next: (o) => (result.order = o), error: (e) => (result.error = e) });
    return result;
  }

  it('should place a delivery order after the simulated latency', fakeAsync(() => {
    setup();
    cart.add(margherita, 2);
    cart.add(pepperoni);
    const placing: boolean[] = [];
    store.isPlacing$.subscribe((p) => placing.push(p));

    const result = place();
    expect(result.order).toBeUndefined();
    tick(800);

    const order = result.order as Order;
    expect(order.id).toBe('ORD-234567');
    expect(order.placedAt).toBe(NOW.toISOString());
    expect(order.status).toBe('confirmed');
    expect(order.lines).toEqual([
      {
        itemId: 'item-1',
        name: 'Margherita',
        unitPriceMinor: 1200,
        quantity: 2,
        note: '',
        lineTotalMinor: 2400,
      },
      {
        itemId: 'item-2',
        name: 'Pepperoni',
        unitPriceMinor: 1500,
        quantity: 1,
        note: '',
        lineTotalMinor: 1500,
      },
    ]);
    expect(order.pricing.subtotalMinor).toBe(3900);
    expect(order.pricing.deliveryFeeMinor).toBe(0); // above the free-delivery threshold
    expect(order.pricing.totalMinor).toBe(3900 + 312);
    expect(order.estimatedMinutes).toEqual({ min: 30, max: 40 });
    expect(placing).toEqual([false, true, false]);
  }));

  it('should store the order, clear the cart and make it retrievable', fakeAsync(() => {
    setup();
    cart.add(margherita);

    const result = place();
    tick(800);
    const { order } = result;

    expect(cart.currentState.lines).toEqual([]);
    expect(store.getOrder(order?.id ?? '')).toEqual(order as Order);
    expect(JSON.parse(storage.getItem(KEY) ?? '[]').length).toBe(1);
    let selected: Order | null = null;
    store.selectOrder(order?.id ?? '').subscribe((o) => (selected = o));
    expect(selected).toEqual(order as unknown as null);
    expect(store.getOrder('ORD-NOPE22')).toBeNull();
  }));

  it('should trim customer input and normalise the e-mail', fakeAsync(() => {
    setup();
    cart.add(margherita);

    const result = place();
    tick(800);
    const { order, error } = result;

    expect(error).toBeUndefined();
    expect(order?.customer).toEqual({
      fullName: 'Sam Lee',
      phone: '555-0100',
      email: 'sam@example.com',
    });
    expect(order?.fulfilment).toEqual({
      type: 'delivery',
      address: {
        street: '1 Way',
        area: 'Old Town',
        city: 'Testville',
        landmark: '',
        instructions: 'Ring twice',
      },
    });
  }));

  it('should use pickup times and no delivery fee for pickup orders', fakeAsync(() => {
    setup();
    cart.add(margherita);

    const result = place(PICKUP);
    tick(800);
    const { order } = result;

    expect(order?.estimatedMinutes).toEqual({ min: 15, max: 20 });
    expect(order?.pricing.deliveryFeeMinor).toBe(0);
  }));

  it('should fail when the menu has not loaded', () => {
    setup({ loadMenu: false });

    expect((place().error as OrderPlacementError).code).toBe('MENU_NOT_LOADED');
  });

  it('should fail business-rule violations without placing anything', () => {
    setup();

    const { error } = place();

    expect((error as OrderPlacementError).code).toBe('EMPTY_CART');
    expect(storage.getItem(KEY)).toBeNull();
  });

  it('should reject a second order while one is being placed', fakeAsync(() => {
    setup();
    cart.add(margherita);

    const first = place();
    expect(store.isPlacingNow).toBeTrue();
    const second = place();
    tick(800);

    expect(store.isPlacingNow).toBeFalse();
    expect(first.order).toBeDefined();
    expect((second.error as OrderPlacementError).code).toBe('ORDER_IN_PROGRESS');
  }));

  it('should keep only the most recent orders', fakeAsync(() => {
    setup({ maxStoredOrders: 2 });
    randomBytes = [
      [0, 0, 0, 0, 0, 1],
      [0, 0, 0, 0, 0, 2],
      [0, 0, 0, 0, 0, 3],
    ];
    const ids: string[] = [];
    for (let i = 0; i < 3; i++) {
      cart.add(margherita);
      ids.push(place().order?.id ?? '');
      tick(800);
    }

    expect(ids.length).toBe(3);
    expect(store.getOrder('ORD-222223')).toBeNull();
    expect(JSON.parse(storage.getItem(KEY) ?? '[]').map((o: Order) => o.id)).toEqual([
      'ORD-222225',
      'ORD-222224',
    ]);
  }));

  it('should generate a new reference if the first one is already taken', fakeAsync(() => {
    setup();
    randomBytes = [
      [0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0],
      [1, 1, 1, 1, 1, 1],
    ];
    cart.add(margherita);
    const first = place();
    tick(800);
    cart.add(margherita);
    const second = place();
    tick(800);

    expect(first.order?.id).toBe('ORD-222222');
    expect(second.order?.id).toBe('ORD-333333');
  }));

  it('should give up (and place nothing) if no unique reference can be generated', fakeAsync(() => {
    setup();
    randomBytes = Array.from({ length: 12 }, () => [0, 0, 0, 0, 0, 0]);
    cart.add(margherita);
    place();
    tick(800);
    cart.add(margherita);

    const { error } = place();
    tick(800);

    expect((error as Error).message).toContain('unique order reference');
    expect(cart.currentState.lines.length).toBe(1);
  }));

  it('should restore stored orders and clear history on request', fakeAsync(() => {
    setup();
    cart.add(margherita);
    const result = place();
    tick(800);
    const { order } = result;
    TestBed.resetTestingModule();

    setup({ stored: [order] });
    expect(store.getOrder(order?.id ?? '')).not.toBeNull();

    store.clearHistory();
    expect(store.getOrder(order?.id ?? '')).toBeNull();
    expect(storage.getItem(KEY)).toBeNull();
  }));
});
