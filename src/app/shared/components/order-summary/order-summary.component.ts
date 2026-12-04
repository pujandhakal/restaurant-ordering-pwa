import { NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { BasisPoints, FulfilmentType, PriceBreakdown } from '@domain/models';

import { MoneyPipe } from '../../pipes/money.pipe';

/**
 * Price breakdown of an order (cart, checkout review and confirmation). Presentational: the
 * numbers always come from the domain pricing rules. Project actions (such as "Checkout") as content.
 */
@Component({
  selector: 'app-order-summary',
  standalone: true,
  imports: [NgIf, MoneyPipe],
  templateUrl: './order-summary.component.html',
  styleUrls: ['./order-summary.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderSummaryComponent {
  @Input() pricing!: PriceBreakdown;
  @Input() fulfilmentType: FulfilmentType = 'delivery';
  /** Shown next to "Tax" when known; `null` for snapshots that only store the amount. */
  @Input() taxRateBasisPoints: BasisPoints | null = null;
  @Input() heading = 'Order summary';
  @Input() headingLevel: 2 | 3 = 2;
  /** Show "Add $x more for free delivery" when it applies. */
  @Input() showFreeDeliveryHint = true;

  get itemsLabel(): string {
    const count = this.pricing.itemCount;
    return `${count} ${count === 1 ? 'item' : 'items'}`;
  }

  /** "Tax (8%)", "Tax (8.75%)", or "Tax" when the rate is unknown. */
  get taxLabel(): string {
    return this.taxRateBasisPoints === null
      ? 'Tax'
      : `Tax (${Number((this.taxRateBasisPoints / 100).toFixed(2))}%)`;
  }

  get isDelivery(): boolean {
    return this.fulfilmentType === 'delivery';
  }

  get deliveryIsFree(): boolean {
    return this.pricing.deliveryFeeMinor === 0;
  }

  get amountToFreeDelivery(): number {
    return this.showFreeDeliveryHint ? (this.pricing.amountToFreeDeliveryMinor ?? 0) : 0;
  }
}
