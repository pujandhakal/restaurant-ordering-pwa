import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, inject, ViewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { APP_CONFIG } from '@core/config/app-config';
import { NotificationService } from '@core/services/notification.service';
import { CartLine, CartLineView, FeeRules, FulfilmentType, PriceBreakdown } from '@domain/models';
import { CartStore } from '@domain/state/cart.store';
import { LoadStatus, MenuStore } from '@domain/state/menu.store';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { OrderSummaryComponent } from '@shared/components/order-summary/order-summary.component';
import { SkeletonCardComponent } from '@shared/components/skeleton-card/skeleton-card.component';
import { StickyActionBarComponent } from '@shared/components/sticky-action-bar/sticky-action-bar.component';
import { MoneyPipe } from '@shared/pipes/money.pipe';
import { ConfirmationService, SharedModule } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { combineLatest, map, Observable, startWith } from 'rxjs';

import { CartLineComponent } from '../../components/cart-line/cart-line.component';

interface CartContent {
  readonly lines: readonly CartLineView[];
  readonly pricing: PriceBreakdown;
  readonly fees: FeeRules;
}

export interface CartViewModel {
  readonly status: LoadStatus;
  readonly isEmpty: boolean;
  readonly fulfilmentType: FulfilmentType;
  /** `null` until the catalogue has loaded (lines are priced from it). */
  readonly content: CartContent | null;
}

/** The cart (journey steps 8–9): review and adjust items, see the totals, then go to checkout. */
@Component({
  selector: 'app-cart-page',
  standalone: true,
  imports: [
    AsyncPipe,
    NgIf,
    NgFor,
    RouterLink,
    ButtonModule,
    ConfirmDialogModule,
    SharedModule,
    EmptyStateComponent,
    OrderSummaryComponent,
    SkeletonCardComponent,
    StickyActionBarComponent,
    MoneyPipe,
    CartLineComponent,
  ],
  providers: [ConfirmationService],
  templateUrl: './cart-page.component.html',
  styleUrls: ['./cart-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartPageComponent {
  @ViewChild('heading') private readonly headingRef?: ElementRef<HTMLElement>;

  private readonly cart = inject(CartStore);
  private readonly menu = inject(MenuStore);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);
  private readonly confirmation = inject(ConfirmationService);

  readonly maxQuantity = inject(APP_CONFIG).maxItemQuantity;
  readonly skeletons = [0, 1];
  /** The dialog is narrower than the screen on phones. */
  readonly dialogBreakpoints = { '575px': 'calc(100vw - 2rem)' }; // widths, unlike p-toast's

  readonly vm$: Observable<CartViewModel> = combineLatest([
    this.menu.status$,
    this.cart.isEmpty$,
    this.cart.fulfilmentType$,
    combineLatest([this.cart.lineViews$, this.cart.pricing$, this.menu.restaurant$]).pipe(
      map(([lines, pricing, restaurant]) => ({ lines, pricing, fees: restaurant.fees })),
      startWith(null),
    ),
  ]).pipe(
    map(([status, isEmpty, fulfilmentType, content]) => ({
      status,
      isEmpty,
      fulfilmentType,
      content,
    })),
  );

  changeQuantity(line: CartLineView, quantity: number): void {
    this.cart.setQuantity(line.item.id, quantity);
  }

  /** Removes a line, offering "Undo", and keeps keyboard focus on the page. */
  removeLine(view: CartLineView, index: number): void {
    const line: CartLine = { itemId: view.item.id, quantity: view.quantity, note: view.note };
    this.cart.remove(line.itemId);
    this.notifications.info('Removed from cart', view.item.name, {
      label: 'Undo',
      run: () => this.cart.restore(line, index),
    });
    this.focusHeading();
  }

  confirmClear(): void {
    this.confirmation.confirm({
      header: 'Clear your cart?',
      message: 'Every item will be removed from your cart.',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Clear cart',
      rejectLabel: 'Keep items',
      acceptButtonStyleClass: 'p-button-danger',
      rejectButtonStyleClass: 'p-button-text',
      defaultFocus: 'reject',
      accept: () => {
        this.cart.clear();
        this.notifications.info('Your cart is empty');
        this.focusHeading();
      },
    });
  }

  checkout(): void {
    void this.router.navigate(['/checkout']);
  }

  retry(): void {
    this.menu.load();
  }

  trackByItem(_index: number, line: CartLineView): string {
    return line.item.id;
  }

  trackByIndex(index: number): number {
    return index;
  }

  private focusHeading(): void {
    this.headingRef?.nativeElement.focus();
  }
}
