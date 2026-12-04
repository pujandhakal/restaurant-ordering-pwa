import { AsyncPipe, DatePipe, NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NotificationService } from '@core/services/notification.service';
import { Order } from '@domain/models';
import { OrderStore } from '@domain/state/order.store';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { MoneyPipe } from '@shared/pipes/money.pipe';
import { ConfirmationService, SharedModule } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { combineLatest, map, Observable } from 'rxjs';

export interface OrderListItem {
  readonly id: string;
  readonly placedAt: string;
  readonly itemCount: number;
  readonly totalMinor: number;
  /** "Delivery" / "Pickup". */
  readonly fulfilmentLabel: string;
}

export interface OrdersViewModel {
  readonly orders: readonly OrderListItem[];
  /** Reference from a link that does not match an order on this device. */
  readonly missing: string | null;
}

/** Orders placed on this device (newest first), and where unknown order links end up. */
@Component({
  selector: 'app-orders-page',
  standalone: true,
  imports: [
    AsyncPipe,
    DatePipe,
    NgFor,
    NgIf,
    RouterLink,
    ButtonModule,
    ConfirmDialogModule,
    SharedModule,
    EmptyStateComponent,
    MoneyPipe,
  ],
  providers: [ConfirmationService],
  templateUrl: './orders-page.component.html',
  styleUrls: ['./orders-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrdersPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly orders = inject(OrderStore);
  private readonly confirmation = inject(ConfirmationService);
  private readonly notifications = inject(NotificationService);

  readonly dialogBreakpoints = { '575px': 'calc(100vw - 2rem)' };

  readonly vm$: Observable<OrdersViewModel> = combineLatest([
    this.orders.orders$,
    this.route.queryParamMap,
  ]).pipe(
    map(([orders, params]) => ({
      orders: orders.map(toListItem),
      missing: params.get('missing') || null,
    })),
  );

  trackById(_index: number, order: OrderListItem): string {
    return order.id;
  }

  confirmClear(): void {
    this.confirmation.confirm({
      header: 'Clear your order history?',
      message: 'Your past orders will be removed from this device. This cannot be undone.',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Clear history',
      rejectLabel: 'Keep orders',
      acceptButtonStyleClass: 'p-button-danger',
      rejectButtonStyleClass: 'p-button-text',
      defaultFocus: 'reject',
      accept: () => {
        this.orders.clearHistory();
        this.notifications.info('Order history cleared');
      },
    });
  }
}

function toListItem(order: Order): OrderListItem {
  return {
    id: order.id,
    placedAt: order.placedAt,
    itemCount: order.pricing.itemCount,
    totalMinor: order.pricing.totalMinor,
    fulfilmentLabel: order.fulfilment.type === 'delivery' ? 'Delivery' : 'Pickup',
  };
}
