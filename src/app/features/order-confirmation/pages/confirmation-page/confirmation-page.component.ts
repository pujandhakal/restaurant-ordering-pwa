import { AsyncPipe, DatePipe, DOCUMENT, formatDate, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, LOCALE_ID } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NotificationService } from '@core/services/notification.service';
import { Order, OrderLine, Restaurant } from '@domain/models';
import { CartStore } from '@domain/state/cart.store';
import { MenuStore } from '@domain/state/menu.store';
import { OrderStore } from '@domain/state/order.store';
import { getOrderEta } from '@domain/utils/order-eta';
import { OrderSummaryComponent } from '@shared/components/order-summary/order-summary.component';
import { MoneyPipe } from '@shared/pipes/money.pipe';
import { ButtonModule } from 'primeng/button';
import { combineLatest, filter, map, Observable, startWith, switchMap } from 'rxjs';

import { OrderLinesComponent } from '../../components/order-lines/order-lines.component';

export interface ConfirmationViewModel {
  readonly order: Order;
  readonly firstName: string;
  /** "Arriving between 12:30 PM and 12:40 PM", "Ready for pickup at 11:30 AM" … */
  readonly etaLabel: string;
  readonly paymentLabel: string;
  readonly restaurant: Restaurant | null;
}

/** Journey step 15: the order is placed. Survives reloads (orders are stored on the device). */
@Component({
  selector: 'app-confirmation-page',
  standalone: true,
  imports: [
    AsyncPipe,
    DatePipe,
    NgIf,
    RouterLink,
    ButtonModule,
    MoneyPipe,
    OrderSummaryComponent,
    OrderLinesComponent,
  ],
  templateUrl: './confirmation-page.component.html',
  styleUrls: ['./confirmation-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmationPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly orders = inject(OrderStore);
  private readonly menu = inject(MenuStore);
  private readonly cart = inject(CartStore);
  private readonly notifications = inject(NotificationService);
  private readonly locale = inject(LOCALE_ID);
  private readonly clipboard = inject(DOCUMENT).defaultView?.navigator.clipboard;

  readonly vm$: Observable<ConfirmationViewModel> = this.route.paramMap.pipe(
    map((params) => params.get('orderId') ?? ''),
    switchMap((id) =>
      combineLatest([this.orders.selectOrder(id), this.menu.restaurant$.pipe(startWith(null))]),
    ),
    filter((pair): pair is [Order, Restaurant | null] => pair[0] !== null),
    map(([order, restaurant]) => ({
      order,
      restaurant,
      firstName: order.customer.fullName.split(/\s+/)[0] ?? '',
      etaLabel: this.describeEta(order, restaurant),
      paymentLabel:
        order.paymentMethod === 'cash-on-delivery'
          ? 'Cash on delivery: pay when your order arrives.'
          : 'Pay at pickup: pay when you collect your order.',
    })),
  );

  constructor() {
    this.menu.load();
  }

  get canCopy(): boolean {
    return typeof this.clipboard?.writeText === 'function';
  }

  copyReference(id: string): void {
    this.clipboard?.writeText(id).then(
      () => this.notifications.success('Order number copied', id),
      () => this.notifications.warn("Couldn't copy the order number", id),
    );
  }

  /** Puts the same dishes back in the cart (those still on the menu) and opens the cart. */
  orderAgain(lines: readonly OrderLine[]): void {
    const items = new Map(this.menu.currentCatalog?.items.map((item) => [item.id, item]));
    const added = lines.filter((line) => {
      const item = items.get(line.itemId);
      return item !== undefined && this.cart.add(item, line.quantity, line.note || undefined);
    }).length;
    const skipped = lines.length - added;

    if (added === 0) {
      this.notifications.warn('Nothing to add', 'These dishes are no longer available.');
      return;
    }
    this.notifications.success(
      'Added to cart',
      skipped > 0
        ? `${added} of ${lines.length} dishes. The others are no longer available.`
        : `${added} ${added === 1 ? 'dish' : 'dishes'}`,
    );
    void this.router.navigate(['/cart']);
  }

  private describeEta(order: Order, restaurant: Restaurant | null): string {
    const eta = getOrderEta(order, restaurant?.openingHours ?? []);
    const time = (date: Date): string => formatDate(date, 'shortTime', this.locale);
    const isToday = new Date(order.placedAt).toDateString() === eta.from.toDateString();
    const day = isToday ? '' : ` on ${formatDate(eta.from, 'EEEE', this.locale)}`;
    if (eta.scheduled) {
      return `Ready for pickup at ${time(eta.from)}${day}`;
    }
    const window = `${time(eta.from)} and ${time(eta.to)}${day}`;
    return order.fulfilment.type === 'delivery'
      ? `Arriving between ${window}`
      : `Ready for pickup between ${window}`;
  }
}
