import { NgIf, NgOptimizedImage } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { MenuItem, Restaurant } from '@domain/models';
import { MoneyPipe } from '@shared/pipes/money.pipe';

export interface FeaturedOrder {
  readonly item: MenuItem;
  readonly quantity: number;
}

/**
 * Restaurant introduction: headline, a link to the menu and a featured dish with a quick
 * "order now". Content projected with the `heroFooter` attribute (the
 * category carousel) sits under the quick order.
 */
@Component({
  selector: 'app-home-hero',
  standalone: true,
  imports: [NgIf, NgOptimizedImage, RouterLink, MoneyPipe],
  templateUrl: './home-hero.component.html',
  styleUrls: ['./home-hero.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeHeroComponent implements OnChanges {
  @Input() restaurant!: Restaurant;
  /** Dish shown on the hero card with a quick order; `null` hides the quick order. */
  @Input() featured: MenuItem | null = null;
  @Input() maxQuantity = 20;

  /** Emitted by "Order now" with the chosen quantity of the featured dish. */
  @Output() readonly orderFeatured = new EventEmitter<FeaturedOrder>();

  quantity = 1;

  get totalMinor(): number {
    return (this.featured?.priceMinor ?? 0) * this.quantity;
  }

  ngOnChanges(changes: SimpleChanges): void {
    const featured = changes['featured'];
    if (featured && featured.previousValue?.id !== featured.currentValue?.id) {
      this.quantity = 1;
    }
  }

  decrease(): void {
    this.quantity = Math.max(1, this.quantity - 1);
  }

  increase(): void {
    this.quantity = Math.min(this.maxQuantity, this.quantity + 1);
  }

  order(): void {
    if (this.featured) {
      this.orderFeatured.emit({ item: this.featured, quantity: this.quantity });
    }
  }
}
