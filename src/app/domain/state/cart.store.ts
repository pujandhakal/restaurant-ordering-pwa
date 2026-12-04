import { inject, Injectable, OnDestroy } from '@angular/core';
import { APP_CONFIG } from '@core/config/app-config';
import { LoggerService } from '@core/services/logger.service';
import { StorageService } from '@core/services/storage.service';
import { combineLatest, map, Observable, shareReplay, Subject, takeUntil } from 'rxjs';

import {
  CartLine,
  CartLineView,
  CartState,
  FulfilmentType,
  MenuItem,
  PriceBreakdown,
} from '../models';
import { isCartState } from '../utils/model-guards';
import { calculatePriceBreakdown } from '../utils/pricing';
import { MenuStore } from './menu.store';
import { Store } from './store';

export const CART_STORAGE_KEY = 'cart';
export const MAX_NOTE_LENGTH = 200;

const EMPTY_CART: CartState = { lines: [], fulfilmentType: 'delivery' };

/**
 * The shopping cart: persisted to LocalStorage, synced across tabs, and priced from the catalogue.
 *
 * Only `{ itemId, quantity, note }` is stored. Names, images and prices are always re-derived from
 * the current catalogue, so editing LocalStorage cannot change what a customer pays.
 */
@Injectable({ providedIn: 'root' })
export class CartStore extends Store<CartState> implements OnDestroy {
  private readonly storage = inject(StorageService);
  private readonly menu = inject(MenuStore);
  private readonly logger = inject(LoggerService);
  private readonly maxQuantity = inject(APP_CONFIG).maxItemQuantity;
  private readonly destroy$ = new Subject<void>();

  readonly lines$ = this.select((s) => s.lines);
  readonly fulfilmentType$ = this.select((s) => s.fulfilmentType);
  readonly isEmpty$ = this.select((s) => s.lines.length === 0);
  /** Sum of quantities, for the navigation badge. */
  readonly totalQuantity$ = this.select((s) =>
    s.lines.reduce((sum, line) => sum + line.quantity, 0),
  );

  /** Lines resolved against the catalogue (emits after the catalogue loads). */
  readonly lineViews$: Observable<readonly CartLineView[]> = combineLatest([
    this.lines$,
    this.menu.itemsById$,
  ]).pipe(
    map(([lines, itemsById]) => toLineViews(lines, itemsById)),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  /** Live price breakdown for the current fulfilment type. */
  readonly pricing$: Observable<PriceBreakdown> = combineLatest([
    this.lineViews$,
    this.fulfilmentType$,
    this.menu.restaurant$,
  ]).pipe(
    map(([views, fulfilmentType, restaurant]) =>
      calculatePriceBreakdown(
        views.map((v) => ({ unitPriceMinor: v.item.priceMinor, quantity: v.quantity })),
        fulfilmentType,
        restaurant.fees,
      ),
    ),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  constructor() {
    super(EMPTY_CART);
    const stored = this.storage.read(CART_STORAGE_KEY, isCartState);
    if (stored) {
      this.setState(() => this.normalise(stored));
    }

    // Another tab changed the cart: adopt its state (no write-back, which would echo the event).
    this.storage
      .externalChanges(CART_STORAGE_KEY, isCartState)
      .pipe(takeUntil(this.destroy$))
      .subscribe((state) => this.setState(() => (state ? this.normalise(state) : EMPTY_CART)));

    // Drop lines whose item no longer exists or is sold out, once the catalogue is known.
    this.menu.itemsById$
      .pipe(takeUntil(this.destroy$))
      .subscribe((itemsById) => this.prune(itemsById));
  }

  /** Current cart, for synchronous reads (for example, when placing an order). */
  get currentState(): CartState {
    return this.snapshot;
  }

  /** Quantity of one item in the cart (0 when absent). */
  quantityOf(itemId: string): Observable<number> {
    return this.select((s) => s.lines.find((line) => line.itemId === itemId)?.quantity ?? 0);
  }

  /**
   * Adds `quantity` of an item, merging with an existing line (quantities are capped at the maximum).
   * Returns `false` when the item cannot be added (unavailable or invalid quantity).
   */
  add(item: MenuItem, quantity = 1, note?: string): boolean {
    if (!item.isAvailable || !Number.isInteger(quantity) || quantity < 1) {
      return false;
    }
    this.update((s) => {
      const existing = s.lines.find((line) => line.itemId === item.id);
      const lines = existing
        ? s.lines.map((line) =>
            line.itemId === item.id
              ? {
                  ...line,
                  quantity: this.clamp(line.quantity + quantity),
                  note: note === undefined ? line.note : cleanNote(note),
                }
              : line,
          )
        : [
            ...s.lines,
            { itemId: item.id, quantity: this.clamp(quantity), note: cleanNote(note ?? '') },
          ];
      return { ...s, lines };
    });
    return true;
  }

  /** Sets a line's quantity. 0 or less removes the line; values above the maximum are capped. */
  setQuantity(itemId: string, quantity: number): void {
    if (!Number.isFinite(quantity) || quantity <= 0) {
      this.remove(itemId);
      return;
    }
    this.updateLine(itemId, (line) => ({ ...line, quantity: this.clamp(Math.floor(quantity)) }));
  }

  increment(itemId: string): void {
    this.updateLine(itemId, (line) => ({ ...line, quantity: this.clamp(line.quantity + 1) }));
  }

  /** Decreases a line by one, removing it when it reaches zero. */
  decrement(itemId: string): void {
    const line = this.snapshot.lines.find((l) => l.itemId === itemId);
    if (line) {
      this.setQuantity(itemId, line.quantity - 1);
    }
  }

  setNote(itemId: string, note: string): void {
    this.updateLine(itemId, (line) => ({ ...line, note: cleanNote(note) }));
  }

  remove(itemId: string): void {
    if (this.snapshot.lines.some((line) => line.itemId === itemId)) {
      this.update((s) => ({ ...s, lines: s.lines.filter((line) => line.itemId !== itemId) }));
    }
  }

  /**
   * Puts a removed line back at its former position ("Undo"). Returns `false`, changing nothing,
   * when the item is in the cart again already or is no longer available.
   */
  restore(line: CartLine, index: number): boolean {
    const item = this.menu.currentCatalog?.items.find((i) => i.id === line.itemId);
    if (!item?.isAvailable || this.snapshot.lines.some((l) => l.itemId === line.itemId)) {
      return false;
    }
    this.update((s) => {
      const lines = [...s.lines];
      const at = Math.min(Math.max(Math.floor(index), 0), lines.length);
      lines.splice(at, 0, {
        itemId: line.itemId,
        quantity: this.clamp(Math.floor(line.quantity)),
        note: cleanNote(line.note),
      });
      return { ...s, lines };
    });
    return true;
  }

  setFulfilmentType(fulfilmentType: FulfilmentType): void {
    if (this.snapshot.fulfilmentType !== fulfilmentType) {
      this.update((s) => ({ ...s, fulfilmentType }));
    }
  }

  /** Empties the cart but keeps the chosen fulfilment type. */
  clear(): void {
    this.update((s) => ({ ...s, lines: [] }));
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private updateLine(itemId: string, change: (line: CartLine) => CartLine): void {
    if (this.snapshot.lines.some((line) => line.itemId === itemId)) {
      this.update((s) => ({
        ...s,
        lines: s.lines.map((line) => (line.itemId === itemId ? change(line) : line)),
      }));
    }
  }

  /** Applies a change and persists it. */
  private update(reducer: (state: CartState) => CartState): void {
    this.setState(reducer);
    this.storage.write(CART_STORAGE_KEY, this.snapshot);
  }

  private prune(itemsById: ReadonlyMap<string, MenuItem>): void {
    const kept = this.snapshot.lines.filter((line) => itemsById.get(line.itemId)?.isAvailable);
    if (kept.length < this.snapshot.lines.length) {
      this.logger.info(
        `Removed ${this.snapshot.lines.length - kept.length} unavailable item(s) from the cart.`,
      );
      this.update((s) => ({ ...s, lines: kept }));
    }
  }

  /**
   * Stored carts are user-editable, so they get the same limits as carts built in the app:
   * quantities capped at the maximum, notes trimmed and shortened, one line per item.
   */
  private normalise(state: CartState): CartState {
    const lines = new Map<string, CartLine>();
    for (const line of state.lines) {
      const quantity = this.clamp((lines.get(line.itemId)?.quantity ?? 0) + line.quantity);
      const note = lines.get(line.itemId)?.note ?? cleanNote(line.note);
      lines.set(line.itemId, { itemId: line.itemId, quantity, note });
    }
    return { lines: [...lines.values()], fulfilmentType: state.fulfilmentType };
  }

  private clamp(quantity: number): number {
    return Math.min(Math.max(quantity, 1), this.maxQuantity);
  }
}

function cleanNote(note: string): string {
  return note.trim().slice(0, MAX_NOTE_LENGTH);
}

function toLineViews(
  lines: readonly CartLine[],
  itemsById: ReadonlyMap<string, MenuItem>,
): CartLineView[] {
  return lines.flatMap((line) => {
    const item = itemsById.get(line.itemId);
    return item
      ? [
          {
            item,
            quantity: line.quantity,
            note: line.note,
            lineTotalMinor: item.priceMinor * line.quantity,
          },
        ]
      : [];
  });
}
