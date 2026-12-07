import { DatePipe, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { CheckoutDetails, DeliveryAddress, Restaurant } from '@domain/models';

import { CheckoutStepId } from '../../forms/checkout-progress';

/** What the customer entered on the earlier steps, each with a way back to change it. */
@Component({
  selector: 'app-checkout-entries',
  standalone: true,
  imports: [DatePipe, NgIf],
  templateUrl: './checkout-entries.component.html',
  styleUrls: ['./checkout-entries.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckoutEntriesComponent {
  @Input() details!: CheckoutDetails;
  @Input() restaurant!: Restaurant;

  @Output() readonly edit = new EventEmitter<CheckoutStepId>();

  /** `null` for pickup. */
  get address(): DeliveryAddress | null {
    const { fulfilment } = this.details;
    return fulfilment.type === 'delivery' ? fulfilment.address : null;
  }

  /** ISO time of a scheduled pickup, `null` for as soon as possible. */
  get pickupAt(): string | null {
    const { fulfilment } = this.details;
    return fulfilment.type === 'pickup' ? fulfilment.pickupAt : null;
  }
}
