import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { APP_CONFIG } from '@core/config/app-config';
import { NotificationService } from '@core/services/notification.service';
import { ViewportService } from '@core/services/viewport.service';
import { Catalog, MenuItem, Restaurant } from '@domain/models';
import { CartStore } from '@domain/state/cart.store';
import { LoadStatus, MenuStore } from '@domain/state/menu.store';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { MenuItemCardComponent } from '@shared/components/menu-item-card/menu-item-card.component';
import { SkeletonCardComponent } from '@shared/components/skeleton-card/skeleton-card.component';
import { ButtonModule } from 'primeng/button';
import { SkeletonModule } from 'primeng/skeleton';
import { combineLatest, map, Observable, startWith } from 'rxjs';

import {
  CategoryChipsComponent,
  CategoryChipView,
} from '../../components/category-chips/category-chips.component';
import { FeaturedOrder, HomeHeroComponent } from '../../components/home-hero/home-hero.component';
import { InstallCardComponent } from '../../components/install-card/install-card.component';
import { MobileHomeComponent } from '../../components/mobile-home/mobile-home.component';
import { NewDishesComponent } from '../../components/new-dishes/new-dishes.component';
import { RestaurantInfoComponent } from '../../components/restaurant-info/restaurant-info.component';

export interface DishView {
  readonly item: MenuItem;
  readonly quantity: number;
}

interface LoadedHome {
  readonly restaurant: Restaurant;
  readonly categories: readonly CategoryChipView[];
  /** Dish offered for a quick order on the hero. */
  readonly featured: MenuItem | null;
  readonly popular: readonly DishView[];
  /** New dishes that are not already among the popular ones. */
  readonly newDishes: readonly DishView[];
}

export interface HomeViewModel {
  readonly status: LoadStatus;
  /** `null` until the catalogue has loaded. */
  readonly home: LoadedHome | null;
  readonly cartCount: number;
  /** Desktops get the hero; phones and tablets get the app-style mobile home. */
  readonly isDesktop: boolean;
}

/** Number of popular items shown on the home page. */
export const POPULAR_LIMIT = 8;

/** Number of new dishes shown on the home page. */
export const NEW_LIMIT = 4;

/** Category whose first popular dish is featured on the hero (it matches the hero photo). */
export const FEATURED_CATEGORY_SLUG = 'bowls';

/**
 * Landing page (journey steps 1–3): restaurant introduction, categories and popular dishes. Desktops
 * get a hero with a featured dish; phones and tablets get an app-style layout (MobileHomeComponent).
 */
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
    MobileHomeComponent,
    NewDishesComponent,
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
  private readonly router = inject(Router);

  readonly maxQuantity = inject(APP_CONFIG).maxItemQuantity;
  /** Placeholder cards shown while loading. */
  readonly skeletons = [0, 1, 2, 3];

  readonly vm$: Observable<HomeViewModel> = combineLatest([
    this.menu.status$,
    this.menu.catalog$.pipe(startWith(null)),
    this.cart.lines$,
    this.cart.totalQuantity$,
    inject(ViewportService).isDesktop$,
  ]).pipe(
    map(([status, catalog, lines, cartCount, isDesktop]) => ({
      status,
      cartCount,
      isDesktop,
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

  /** "Order now" on the hero: add the chosen quantity, then go straight to the cart. */
  orderFeatured({ item, quantity }: FeaturedOrder): void {
    if (this.cart.add(item, quantity)) {
      void this.router.navigateByUrl('/cart');
    }
  }

  changeQuantity(item: MenuItem, quantity: number): void {
    this.cart.setQuantity(item.id, quantity);
  }

  trackByItem(_index: number, view: DishView): string {
    return view.item.id;
  }

  trackByIndex(index: number): number {
    return index;
  }

  private toHome(catalog: Catalog, quantities: ReadonlyMap<string, number>): LoadedHome {
    const toView = (item: MenuItem): DishView => ({
      item,
      quantity: quantities.get(item.id) ?? 0,
    });
    const popularItems = catalog.items.filter(
      (item) => item.isAvailable && item.tags.includes('popular'),
    );
    const popular = popularItems.slice(0, POPULAR_LIMIT).map(toView);
    const newDishes = catalog.items
      .filter(
        (item) => item.isAvailable && item.tags.includes('new') && !item.tags.includes('popular'),
      )
      .slice(0, NEW_LIMIT)
      .map(toView);
    const featuredCategory = catalog.categories.find((c) => c.slug === FEATURED_CATEGORY_SLUG);
    const featured =
      popularItems.find((item) => item.categoryId === featuredCategory?.id) ??
      popularItems[0] ??
      null;
    const categories = catalog.categories.map((category): CategoryChipView => {
      const available = catalog.items.filter(
        (item) => item.categoryId === category.id && item.isAvailable,
      );
      return {
        category,
        image: available[0]?.image ?? null,
        fromPriceMinor:
          available.length > 0 ? Math.min(...available.map((item) => item.priceMinor)) : null,
      };
    });
    return {
      restaurant: catalog.restaurant,
      categories,
      featured,
      popular,
      newDishes,
    };
  }
}
