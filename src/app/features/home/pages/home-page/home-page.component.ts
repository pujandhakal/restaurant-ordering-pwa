import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { APP_CONFIG } from '@core/config/app-config';
import { CLOCK } from '@core/config/platform.tokens';
import { NotificationService } from '@core/services/notification.service';
import { Catalog, Category, MenuItem, Restaurant } from '@domain/models';
import { CartStore } from '@domain/state/cart.store';
import { LoadStatus, MenuStore } from '@domain/state/menu.store';
import { getOpenStatus, OpenStatus } from '@domain/utils/opening-hours';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { MenuItemCardComponent } from '@shared/components/menu-item-card/menu-item-card.component';
import { SkeletonCardComponent } from '@shared/components/skeleton-card/skeleton-card.component';
import { ButtonModule } from 'primeng/button';
import { SkeletonModule } from 'primeng/skeleton';
import { combineLatest, map, Observable, startWith } from 'rxjs';

import { CategoryChipsComponent } from '../../components/category-chips/category-chips.component';
import { HomeHeroComponent } from '../../components/home-hero/home-hero.component';
import { InstallCardComponent } from '../../components/install-card/install-card.component';
import { RestaurantInfoComponent } from '../../components/restaurant-info/restaurant-info.component';

export interface PopularItemView {
  readonly item: MenuItem;
  readonly quantity: number;
}

interface LoadedHome {
  readonly restaurant: Restaurant;
  readonly categories: readonly Category[];
  readonly popular: readonly PopularItemView[];
  readonly openStatus: OpenStatus;
}

export interface HomeViewModel {
  readonly status: LoadStatus;
  /** `null` until the catalogue has loaded. */
  readonly home: LoadedHome | null;
  readonly cartCount: number;
}

/** Number of popular items shown on the home page. */
export const POPULAR_LIMIT = 8;

/** Landing page (journey steps 1–3): restaurant introduction, categories and popular dishes. */
@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [
    AsyncPipe,
    NgIf,
    NgFor,
    RouterLink,
    ButtonModule,
    SkeletonModule,
    EmptyStateComponent,
    SkeletonCardComponent,
    MenuItemCardComponent,
    HomeHeroComponent,
    InstallCardComponent,
    CategoryChipsComponent,
    RestaurantInfoComponent,
  ],
  templateUrl: './home-page.component.html',
  styleUrls: ['./home-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomePageComponent {
  private readonly menu = inject(MenuStore);
  private readonly cart = inject(CartStore);
  private readonly notifications = inject(NotificationService);
  private readonly clock = inject(CLOCK);

  readonly maxQuantity = inject(APP_CONFIG).maxItemQuantity;
  /** Placeholder cards shown while loading. */
  readonly skeletons = [0, 1, 2, 3];

  readonly vm$: Observable<HomeViewModel> = combineLatest([
    this.menu.status$,
    this.menu.catalog$.pipe(startWith(null)),
    this.cart.lines$,
    this.cart.totalQuantity$,
  ]).pipe(
    map(([status, catalog, lines, cartCount]) => ({
      status,
      cartCount,
      home: catalog
        ? this.toHome(catalog, new Map(lines.map((l) => [l.itemId, l.quantity])))
        : null,
    })),
  );

  retry(): void {
    this.menu.load();
  }

  addToCart(item: MenuItem): void {
    if (this.cart.add(item)) {
      this.notifications.success('Added to cart', item.name);
    }
  }

  changeQuantity(item: MenuItem, quantity: number): void {
    this.cart.setQuantity(item.id, quantity);
  }

  trackByItem(_index: number, view: PopularItemView): string {
    return view.item.id;
  }

  trackByIndex(index: number): number {
    return index;
  }

  private toHome(catalog: Catalog, quantities: ReadonlyMap<string, number>): LoadedHome {
    const popular = catalog.items
      .filter((item) => item.isAvailable && item.tags.includes('popular'))
      .slice(0, POPULAR_LIMIT)
      .map((item) => ({ item, quantity: quantities.get(item.id) ?? 0 }));
    return {
      restaurant: catalog.restaurant,
      categories: catalog.categories,
      popular,
      openStatus: getOpenStatus(catalog.restaurant.openingHours, this.clock()),
    };
  }
}
