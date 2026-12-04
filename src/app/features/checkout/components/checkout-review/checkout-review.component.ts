import { NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartLineView } from '@domain/models';
import { MoneyPipe } from '@shared/pipes/money.pipe';

/** Compact list of what is being ordered, with a way back to the cart to change it. */
@Component({
  selector: 'app-checkout-review',
  standalone: true,
  imports: [NgFor, NgIf, RouterLink, MoneyPipe],
  template: `
    <ul class="review__lines" data-testid="checkout-review-lines">
      <li *ngFor="let line of lines; trackBy: trackByItem" class="review__line">
        <span class="review__quantity">{{ line.quantity }} ×</span>
        <span class="review__name">
          {{ line.item.name }}
          <small *ngIf="line.note" class="review__note">{{ line.note }}</small>
        </span>
        <span class="review__total">{{ line.lineTotalMinor | money }}</span>
      </li>
    </ul>
    <a class="review__edit" routerLink="/cart" data-testid="checkout-edit-cart">
      <i class="pi pi-pencil" aria-hidden="true"></i> Edit cart
    </a>
  `,
  styleUrls: ['./checkout-review.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckoutReviewComponent {
  @Input() lines: readonly CartLineView[] = [];

  trackByItem(_index: number, line: CartLineView): string {
    return line.item.id;
  }
}
