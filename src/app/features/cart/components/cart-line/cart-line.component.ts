import { NgIf, NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartLineView } from '@domain/models';
import { QuantityStepperComponent } from '@shared/components/quantity-stepper/quantity-stepper.component';
import { DishGradientDirective } from '@shared/directives/dish-gradient.directive';
import { MoneyPipe } from '@shared/pipes/money.pipe';

/** One line of the cart: dish, note, unit price, quantity stepper, line total and remove. */
@Component({
  selector: 'app-cart-line',
  standalone: true,
  imports: [
    NgIf,
    NgOptimizedImage,
    RouterLink,
    DishGradientDirective,
    QuantityStepperComponent,
    MoneyPipe,
  ],
  templateUrl: './cart-line.component.html',
  styleUrls: ['./cart-line.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartLineComponent {
  @Input() line!: CartLineView;
  @Input() maxQuantity = 99;

  @Output() readonly quantityChange = new EventEmitter<number>();
  @Output() readonly remove = new EventEmitter<void>();

  get detailLink(): string {
    return `/menu/${this.line.item.slug}`;
  }

  get removeLabel(): string {
    return `Remove ${this.line.item.name} from cart`;
  }
}
