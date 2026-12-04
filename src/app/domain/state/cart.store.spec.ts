import { TestBed } from '@angular/core/testing';
import { APP_CONFIG, DEFAULT_APP_CONFIG } from '@core/config/app-config';
import { LoggerService } from '@core/services/logger.service';
import { BROWSER_STORAGE } from '@core/services/storage.service';
import { makeCatalog, TEST_ITEMS } from '@testing/catalog.fixture';
import { FakeStorage } from '@testing/fake-storage';
import { firstValueFrom, Observable, Subject } from 'rxjs';

import { Catalog, CartState, MenuItem } from '../models';
import { MenuRepository } from '../repositories/menu.repository';
import { CART_STORAGE_KEY, CartStore, MAX_NOTE_LENGTH } from './cart.store';
import { MenuStore } from './menu.store';

const [margherita, pepperoni, lemonade, soldOut] = TEST_ITEMS;
const KEY = `roa:v1:${CART_STORAGE_KEY}`;

describe('CartStore', () => {
  let storage: Storage;
  let catalog$: Subject<Catalog>;

  function setup(options: { stored?: unknown; browserStorage?: Storage } = {}): CartStore {
    storage = options.browserStorage ?? new FakeStorage();
    if (options.stored !== undefined) {
      storage.setItem(KEY, JSON.stringify(options.stored));
    }
    catalog$ = new Subject<Catalog>();
    TestBed.configureTestingModule({
      providers: [
        { provide: BROWSER_STORAGE, useValue: storage },
        { provide: MenuRepository, useValue: { getCatalog: () => catalog$ } },
        { provide: APP_CONFIG, useValue: { ...DEFAULT_APP_CONFIG, maxItemQuantity: 5 } },
        {
          provide: LoggerService,
          useValue: jasmine.createSpyObj('LoggerService', ['info', 'warn', 'error', 'debug']),
        },
      ],
    });
    return TestBed.inject(CartStore);
  }

  function loadCatalog(): void {
    TestBed.inject(MenuStore).load();
    catalog$.next(makeCatalog());
    catalog$.complete();
  }

  const value = <T>(source: Observable<T>): Promise<T> => firstValueFrom(source);
  const stored = (): CartState => JSON.parse(storage.getItem(KEY) ?? 'null') as CartState;

  describe('adding items', () => {
    it('should add a new line and merge repeated adds', async () => {
      const cart = setup();

      expect(cart.add(margherita)).toBeTrue();
      cart.add(margherita, 2);
      cart.add(pepperoni);

      expect(await value(cart.lines$)).toEqual([
        { itemId: 'item-1', quantity: 3, note: '' },
        { itemId: 'item-2', quantity: 1, note: '' },
      ]);
      expect(await value(cart.totalQuantity$)).toBe(4);
      expect(await value(cart.isEmpty$)).toBeFalse();
    });

    it('should cap quantities at the configured maximum', async () => {
      const cart = setup();

      cart.add(margherita, 4);
      cart.add(margherita, 4);

      expect(await value(cart.quantityOf('item-1'))).toBe(5);
    });

    it('should refuse unavailable items and invalid quantities', async () => {
      const cart = setup();

      expect(cart.add(soldOut)).toBeFalse();
      expect(cart.add(margherita, 0)).toBeFalse();
      expect(cart.add(margherita, 1.5)).toBeFalse();
      expect(await value(cart.isEmpty$)).toBeTrue();
    });

    it('should trim and limit notes, keeping the old note when none is given', async () => {
      const cart = setup();

      cart.add(margherita, 1, '  no basil  ');
      cart.add(margherita, 1);
      expect((await value(cart.lines$))[0].note).toBe('no basil');

      cart.add(margherita, 1, 'x'.repeat(MAX_NOTE_LENGTH + 50));
      expect((await value(cart.lines$))[0].note.length).toBe(MAX_NOTE_LENGTH);
    });
  });

  describe('changing quantities', () => {
    it('should set, floor, cap and remove at zero', async () => {
      const cart = setup();
      cart.add(margherita);

      cart.setQuantity('item-1', 3.7);
      expect(await value(cart.quantityOf('item-1'))).toBe(3);

      cart.setQuantity('item-1', 50);
      expect(await value(cart.quantityOf('item-1'))).toBe(5);

      cart.setQuantity('item-1', 0);
      expect(await value(cart.quantityOf('item-1'))).toBe(0);
      expect(await value(cart.isEmpty$)).toBeTrue();
    });

    it('should increment and decrement, removing the line below one', async () => {
      const cart = setup();
      cart.add(lemonade);

      cart.increment('item-3');
      expect(await value(cart.quantityOf('item-3'))).toBe(2);

      cart.decrement('item-3');
      cart.decrement('item-3');
      expect(await value(cart.isEmpty$)).toBeTrue();
    });

    it('should ignore commands for items that are not in the cart', () => {
      const cart = setup();

      cart.increment('ghost');
      cart.decrement('ghost');
      cart.setQuantity('ghost', 2);
      cart.setNote('ghost', 'hi');
      cart.remove('ghost');

      expect(cart.currentState.lines).toEqual([]);
      expect(storage.getItem(KEY)).toBeNull();
    });

    it('should update notes and remove lines', async () => {
      const cart = setup();
      cart.add(margherita);
      cart.add(pepperoni);

      cart.setNote('item-2', ' extra crispy ');
      cart.remove('item-1');

      expect(await value(cart.lines$)).toEqual([
        { itemId: 'item-2', quantity: 1, note: 'extra crispy' },
      ]);
    });
  });

  describe('fulfilment and clearing', () => {
    it('should switch the fulfilment type and keep it when cleared', async () => {
      const cart = setup();
      cart.add(margherita);

      cart.setFulfilmentType('pickup');
      cart.setFulfilmentType('pickup');
      cart.clear();

      expect(cart.currentState).toEqual({ lines: [], fulfilmentType: 'pickup' });
      expect(await value(cart.fulfilmentType$)).toBe('pickup');
    });
  });

  describe('persistence', () => {
    it('should persist every change', () => {
      const cart = setup();

      cart.add(margherita, 2);

      expect(stored()).toEqual({
        lines: [{ itemId: 'item-1', quantity: 2, note: '' }],
        fulfilmentType: 'delivery',
      });
    });

    it('should restore a valid stored cart', () => {
      const saved: CartState = {
        lines: [{ itemId: 'item-2', quantity: 2, note: '' }],
        fulfilmentType: 'pickup',
      };

      const cart = setup({ stored: saved });

      expect(cart.currentState).toEqual(saved);
    });

    it('should apply the cart limits to a stored cart (it can be edited by hand)', () => {
      const cart = setup({
        stored: {
          lines: [
            { itemId: 'item-1', quantity: 1_000_000, note: `  ${'x'.repeat(500)}  ` },
            { itemId: 'item-2', quantity: 2, note: 'first', extra: 'dropped' },
            { itemId: 'item-2', quantity: 2, note: 'second' },
          ],
          fulfilmentType: 'pickup',
        },
      });

      expect(cart.currentState).toEqual({
        lines: [
          { itemId: 'item-1', quantity: 5, note: 'x'.repeat(MAX_NOTE_LENGTH) }, // max is 5 here
          { itemId: 'item-2', quantity: 4, note: 'first' },
        ],
        fulfilmentType: 'pickup',
      });
    });

    it('should ignore a tampered stored cart', () => {
      const cart = setup({
        stored: { lines: [{ itemId: 'item-1', quantity: -3, priceMinor: 1 }] },
      });

      expect(cart.currentState.lines).toEqual([]);
    });
  });

  describe('with the catalogue loaded', () => {
    it('should resolve lines to items and price them from the catalogue', async () => {
      const cart = setup();
      cart.add(margherita, 2); // 2400
      cart.add(lemonade); // 400
      loadCatalog();

      const views = await value(cart.lineViews$);
      const pricing = await value(cart.pricing$);

      expect(views.map((v) => [v.item.name, v.lineTotalMinor])).toEqual([
        ['Margherita', 2400],
        ['Crème Lemonade', 400],
      ]);
      expect(pricing.subtotalMinor).toBe(2800);
      expect(pricing.deliveryFeeMinor).toBe(299);
      expect(pricing.taxMinor).toBe(224);
      expect(pricing.totalMinor).toBe(3323);
    });

    it('should drop unknown and sold-out items from a restored cart', async () => {
      const cart = setup({
        stored: {
          lines: [
            { itemId: 'item-1', quantity: 1, note: '' },
            { itemId: 'item-4', quantity: 1, note: '' },
            { itemId: 'deleted', quantity: 1, note: '' },
          ],
          fulfilmentType: 'delivery',
        },
      });

      loadCatalog();

      expect((await value(cart.lines$)).map((l) => l.itemId)).toEqual(['item-1']);
      expect(stored().lines.length).toBe(1);
    });
  });

  describe('cross-tab sync', () => {
    const realStore = window.sessionStorage;

    afterEach(() => realStore.clear());

    it('should adopt cart changes made in another tab', async () => {
      const cart = setup({ browserStorage: realStore });
      const other: CartState = {
        lines: [{ itemId: 'item-2', quantity: 4, note: '' }],
        fulfilmentType: 'pickup',
      };

      window.dispatchEvent(
        new StorageEvent('storage', {
          key: KEY,
          newValue: JSON.stringify(other),
          storageArea: realStore,
        }),
      );
      expect(cart.currentState).toEqual(other);

      window.dispatchEvent(
        new StorageEvent('storage', { key: KEY, newValue: null, storageArea: realStore }),
      );
      expect(await value(cart.isEmpty$)).toBeTrue();
    });
  });

  describe('undoing a removal', () => {
    it('should put the line back where it was', async () => {
      const cart = setup();
      loadCatalog();
      cart.add(margherita);
      cart.add(pepperoni, 2, 'well done');
      cart.add(lemonade);

      cart.remove(pepperoni.id);
      expect(cart.restore({ itemId: pepperoni.id, quantity: 2, note: 'well done' }, 1)).toBeTrue();

      expect(await value(cart.lines$)).toEqual([
        { itemId: 'item-1', quantity: 1, note: '' },
        { itemId: 'item-2', quantity: 2, note: 'well done' },
        { itemId: 'item-3', quantity: 1, note: '' },
      ]);
      expect(stored().lines.length).toBe(3);
    });

    it('should clamp the position and quantity', async () => {
      const cart = setup();
      loadCatalog();
      cart.add(margherita);

      cart.restore({ itemId: pepperoni.id, quantity: 50, note: '' }, 9);
      cart.restore({ itemId: lemonade.id, quantity: 1, note: '' }, -3);

      expect((await value(cart.lines$)).map((l) => [l.itemId, l.quantity])).toEqual([
        ['item-3', 1],
        ['item-1', 1],
        ['item-2', 5],
      ]);
    });

    it('should not duplicate a line that is back in the cart, or restore unavailable items', () => {
      const cart = setup();
      cart.add(margherita);
      expect(cart.restore({ itemId: pepperoni.id, quantity: 1, note: '' }, 0)).toBeFalse(); // menu not loaded

      loadCatalog();
      expect(cart.restore({ itemId: margherita.id, quantity: 3, note: '' }, 0)).toBeFalse();
      expect(cart.restore({ itemId: soldOut.id, quantity: 1, note: '' }, 0)).toBeFalse();
      expect(cart.currentState.lines).toEqual([{ itemId: 'item-1', quantity: 1, note: '' }]);
    });
  });

  it('should stop listening when destroyed', () => {
    const cart = setup();
    const add = (item: MenuItem): boolean => cart.add(item);

    cart.ngOnDestroy();

    expect(add(margherita)).toBeTrue();
  });
});
