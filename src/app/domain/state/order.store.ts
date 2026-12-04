import { inject, Injectable } from '@angular/core';
import { APP_CONFIG } from '@core/config/app-config';
import { CLOCK, RANDOM_SOURCE } from '@core/config/platform.tokens';
import { StorageService } from '@core/services/storage.service';
import { defer, finalize, map, Observable, throwError, timer } from 'rxjs';

import { Catalog, CheckoutDetails, Fulfilment, Order, OrderLine } from '../models';
import { isOrderList } from '../utils/model-guards';
import { generateOrderId } from '../utils/order-id';
import { OrderPlacementError, validateOrder } from '../utils/order-validation';
import { calculatePriceBreakdown } from '../utils/pricing';
import { CartStore } from './cart.store';
import { MenuStore } from './menu.store';
import { Store } from './store';

export const ORDERS_STORAGE_KEY = 'orders';
const MAX_ID_ATTEMPTS = 10;

interface OrderState {
  /** Newest first. */
  readonly orders: readonly Order[];
  readonly isPlacing: boolean;
}

/**
 * Places orders (simulated: there is no backend) and keeps a short order history in LocalStorage.
 * Every order is an immutable snapshot of prices at the time it was placed.
 */
@Injectable({ providedIn: 'root' })
export class OrderStore extends Store<OrderState> {
  private readonly storage = inject(StorageService);
  private readonly cart = inject(CartStore);
  private readonly menu = inject(MenuStore);
  private readonly clock = inject(CLOCK);
  private readonly random = inject(RANDOM_SOURCE);
  private readonly config = inject(APP_CONFIG);

  readonly orders$ = this.select((s) => s.orders);
  readonly isPlacing$ = this.select((s) => s.isPlacing);

  constructor() {
    super({ orders: [], isPlacing: false });
    const stored = this.storage.read(ORDERS_STORAGE_KEY, isOrderList);
    if (stored) {
      this.setState((s) => ({ ...s, orders: stored }));
    }
  }

  /** Whether an order is being placed right now (synchronous, for double-submit checks). */
  get isPlacingNow(): boolean {
    return this.snapshot.isPlacing;
  }

  /** Synchronous lookup, for route guards. */
  getOrder(id: string): Order | null {
    return this.snapshot.orders.find((order) => order.id === id) ?? null;
  }

  selectOrder(id: string): Observable<Order | null> {
    return this.orders$.pipe(map((orders) => orders.find((order) => order.id === id) ?? null));
  }

  /**
   * Validates and places an order from the current cart. On success the order is stored, the cart
   * is cleared and the order is emitted. Fails with {@link OrderPlacementError} on a business-rule
   * violation. Unsubscribing before completion cancels the placement.
   */
  placeOrder(details: CheckoutDetails): Observable<Order> {
    return defer(() => {
      if (this.snapshot.isPlacing) {
        return throwError(() => new OrderPlacementError('ORDER_IN_PROGRESS'));
      }
      const catalog = this.menu.currentCatalog;
      if (!catalog) {
        return throwError(() => new OrderPlacementError('MENU_NOT_LOADED'));
      }
      let order: Order;
      try {
        order = this.buildOrder(sanitise(details), catalog);
      } catch (error) {
        return throwError(() => error);
      }

      this.setState((s) => ({ ...s, isPlacing: true }));
      return timer(this.config.orderPlacementDelayMs).pipe(
        map(() => {
          this.save(order);
          this.cart.clear();
          return order;
        }),
        finalize(() => this.setState((s) => ({ ...s, isPlacing: false }))),
      );
    });
  }

  /** Deletes the stored order history (privacy: "clear my data"). */
  clearHistory(): void {
    this.setState((s) => ({ ...s, orders: [] }));
    this.storage.remove(ORDERS_STORAGE_KEY);
  }

  private buildOrder(details: CheckoutDetails, catalog: Catalog): Order {
    const { lines } = this.cart.currentState;
    const itemsById = new Map(catalog.items.map((item) => [item.id, item]));
    const orderLines: OrderLine[] = lines.flatMap((line) => {
      const item = itemsById.get(line.itemId);
      return item
        ? [
            {
              itemId: item.id,
              name: item.name,
              unitPriceMinor: item.priceMinor,
              quantity: line.quantity,
              note: line.note,
              lineTotalMinor: item.priceMinor * line.quantity,
            },
          ]
        : [];
    });
    const { restaurant } = catalog;
    const pricing = calculatePriceBreakdown(orderLines, details.fulfilment.type, restaurant.fees);
    const now = this.clock();

    const error = validateOrder({ details, lines, itemsById, pricing, now });
    if (error) {
      throw new OrderPlacementError(error);
    }

    return {
      ...details,
      id: this.uniqueId(),
      placedAt: now.toISOString(),
      status: 'confirmed',
      lines: orderLines,
      pricing,
      estimatedMinutes:
        details.fulfilment.type === 'delivery'
          ? restaurant.deliveryMinutes
          : restaurant.pickupMinutes,
    };
  }

  /** A reference not used by any stored order. Bounded, so a faulty random source can never hang the app. */
  private uniqueId(): string {
    for (let attempt = 0; attempt < MAX_ID_ATTEMPTS; attempt++) {
      const id = generateOrderId(this.random);
      if (!this.getOrder(id)) {
        return id;
      }
    }
    throw new Error('Could not generate a unique order reference.');
  }

  private save(order: Order): void {
    this.setState((s) => ({
      ...s,
      orders: [order, ...s.orders].slice(0, this.config.maxStoredOrders),
    }));
    this.storage.write(ORDERS_STORAGE_KEY, this.snapshot.orders);
  }
}

/** Trims free-text input and normalises the e-mail before it is stored. */
function sanitise(details: CheckoutDetails): CheckoutDetails {
  const fulfilment: Fulfilment =
    details.fulfilment.type === 'delivery'
      ? {
          type: 'delivery',
          address: {
            street: details.fulfilment.address.street.trim(),
            area: details.fulfilment.address.area.trim(),
            city: details.fulfilment.address.city.trim(),
            landmark: details.fulfilment.address.landmark.trim(),
            instructions: details.fulfilment.address.instructions.trim(),
          },
        }
      : details.fulfilment;
  return {
    customer: {
      fullName: details.customer.fullName.trim(),
      phone: details.customer.phone.trim(),
      email: details.customer.email.trim().toLowerCase(),
    },
    fulfilment,
    paymentMethod: details.paymentMethod,
  };
}
