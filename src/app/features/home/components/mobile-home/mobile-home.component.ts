import { NgFor, NgIf, NgOptimizedImage } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  inject,
  Input,
  Output,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { BrandLogoComponent } from '@core/layout/brand-logo/brand-logo.component';
import { formatBadgeCount } from '@core/layout/navigation';
import { MenuItem, Restaurant } from '@domain/models';

import { CategoryChipView } from '../category-chips/category-chips.component';
import { FoodTileComponent } from '../food-tile/food-tile.component';
import { HeadlineArtComponent } from '../headline-art/headline-art.component';
import { OpenStatusComponent } from '../open-status/open-status.component';

export interface FoodTileView {
  readonly item: MenuItem;
  readonly quantity: number;
}

/** Number of tiles whose photos load eagerly (the first row is above the fold). */
const EAGER_TILES = 2;

/**
 * Phone and tablet home page: logo, location (opens the restaurant details) and cart in a soft gradient
 * header, an illustrated greeting, whether the restaurant is open, search, round category shortcuts, then a sheet
 * with a two-column grid of popular dishes.
 */
@Component({
  selector: 'app-mobile-home',
  standalone: true,
  imports: [
    NgFor,
    NgIf,
    NgOptimizedImage,
    RouterLink,
    BrandLogoComponent,
    FoodTileComponent,
    HeadlineArtComponent,
    OpenStatusComponent,
  ],
  templateUrl: './mobile-home.component.html',
  styleUrls: ['./mobile-home.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MobileHomeComponent {
  @Input() restaurant!: Restaurant;
  @Input() categories: readonly CategoryChipView[] = [];
  @Input() popular: readonly FoodTileView[] = [];
  @Input() cartCount = 0;
  @Input() maxQuantity = 20;

  @Output() readonly add = new EventEmitter<MenuItem>();

  readonly eagerTiles = EAGER_TILES;

  private readonly router = inject(Router);

  /** An even number of dishes, so the two-column grid has no gap at the end. */
  get tiles(): readonly FoodTileView[] {
    const count = this.popular.length;
    return count > 1 ? this.popular.slice(0, count - (count % 2)) : this.popular;
  }

  get cartBadge(): string {
    return formatBadgeCount(this.cartCount);
  }

  get cartLabel(): string {
    if (this.cartCount === 0) {
      return 'Cart';
    }
    return `Cart, ${this.cartCount} ${this.cartCount === 1 ? 'item' : 'items'}`;
  }

  /** Opens the menu filtered by the search term (or the whole menu when it is empty). */
  search(event: Event, term: string): void {
    event.preventDefault();
    const q = term.trim();
    void this.router.navigate(['/menu'], { queryParams: q ? { q } : {} });
  }

  trackByCategory(_index: number, view: CategoryChipView): string {
    return view.category.id;
  }

  trackByItem(_index: number, view: FoodTileView): string {
    return view.item.id;
  }
}
