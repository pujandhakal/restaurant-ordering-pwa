import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

export type StepperSize = 'sm' | 'md';

/**
 * Accessible −/+ quantity control. Presentational: it never changes `quantity` itself, it only
 * emits the requested value. When `min` is 0 and the quantity is 1, the decrement button becomes
 * "remove" (trash icon).
 */
@Component({
  selector: 'app-quantity-stepper',
  standalone: true,
  templateUrl: './quantity-stepper.component.html',
  styleUrls: ['./quantity-stepper.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuantityStepperComponent {
  @Input() quantity = 1;
  @Input() min = 1;
  @Input() max = 99;
  @Input() size: StepperSize = 'md';
  /** Used in accessible labels, e.g. "Increase quantity of Margherita". */
  @Input() itemName = '';

  @Output() readonly quantityChange = new EventEmitter<number>();

  get canDecrement(): boolean {
    return this.quantity > this.min;
  }

  get canIncrement(): boolean {
    return this.quantity < this.max;
  }

  get decrementRemoves(): boolean {
    return this.min === 0 && this.quantity <= 1;
  }

  get decrementIcon(): string {
    return this.decrementRemoves ? 'pi pi-trash' : 'pi pi-minus';
  }

  get decrementLabel(): string {
    return this.decrementRemoves
      ? `Remove ${this.subject}`
      : `Decrease quantity of ${this.subject}`;
  }

  get incrementLabel(): string {
    return `Increase quantity of ${this.subject}`;
  }

  get groupLabel(): string {
    return `Quantity of ${this.subject}`;
  }

  private get subject(): string {
    return this.itemName || 'item';
  }

  decrement(): void {
    if (this.canDecrement) {
      this.quantityChange.emit(this.quantity - 1);
    }
  }

  increment(): void {
    if (this.canIncrement) {
      this.quantityChange.emit(this.quantity + 1);
    }
  }
}
