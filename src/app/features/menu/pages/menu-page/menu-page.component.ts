import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnDestroy, OnInit } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { APP_CONFIG } from '@core/config/app-config';
import { HapticsService } from '@core/services/haptics.service';
import { NotificationService } from '@core/services/notification.service';
import { Catalog, Category, MenuItem } from '@domain/models';
import { CartStore } from '@domain/state/cart.store';
import { LoadStatus, MenuStore } from '@domain/state/menu.store';
import { filterMenuItems } from '@domain/utils/menu-search';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { MenuItemCardComponent } from '@shared/components/menu-item-card/menu-item-card.component';
import { SkeletonCardComponent } from '@shared/components/skeleton-card/skeleton-card.component';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import {
  combineLatest,
  debounceTime,
  distinctUntilChanged,
  map,
  Observable,
  shareReplay,
  startWith,
  Subject,
  takeUntil,
} from 'rxjs';

import {
  CategoryTab,
  CategoryTabsComponent,
} from '../../components/category-tabs/category-tabs.component';
import { ViewCartBarComponent } from '../../components/view-cart-bar/view-cart-bar.component';

export interface MenuItemView {
  readonly item: MenuItem;
  readonly quantity: number;
}

export interface MenuSection {
  readonly category: Category;
  readonly items: readonly MenuItemView[];
}

interface MenuQuery {
  readonly term: string;
  readonly categorySlug: string | null;
}

interface LoadedMenu {
  readonly tabs: readonly CategoryTab[];
  readonly sections: readonly MenuSection[];
  readonly resultCount: number;
  /** The `?category` slug does not exist (stale or mistyped link). */
  readonly unknownCategory: boolean;
}

export interface MenuViewModel {
  readonly status: LoadStatus;
  readonly query: MenuQuery;
  readonly menu: LoadedMenu | null;
  readonly cartCount: number;
  readonly subtotalMinor: number;
  readonly resultsMessage: string;
}

/** The menu (journey steps 3–6): category filter, debounced search and item cards, all URL-driven. */
@Component({
  selector: 'app-menu-page',
  standalone: true,
  imports: [
    AsyncPipe,
    NgIf,
    NgFor,
    ReactiveFormsModule,
    ButtonModule,
    InputTextModule,
    EmptyStateComponent,
    SkeletonCardComponent,
    MenuItemCardComponent,
    CategoryTabsComponent,
    ViewCartBarComponent,
  ],
  templateUrl: './menu-page.component.html',
  styleUrls: ['./menu-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuPageComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly menuStore = inject(MenuStore);
  private readonly cart = inject(CartStore);
  private readonly notifications = inject(NotificationService);
  private readonly haptics = inject(HapticsService);
  private readonly config = inject(APP_CONFIG);
  private readonly destroy$ = new Subject<void>();

  readonly search = new FormControl('', { nonNullable: true });
  readonly maxQuantity = this.config.maxItemQuantity;
  readonly skeletons = [0, 1, 2, 3, 4, 5];

  /** The URL is the single source of truth for the filter (deep links, reload, back button). */
  private readonly query$: Observable<MenuQuery> = this.route.queryParamMap.pipe(
    map((params) => ({
      term: (params.get('q') ?? '').trim(),
      categorySlug: params.get('category') || null,
    })),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  readonly vm$: Observable<MenuViewModel> = combineLatest([
    this.menuStore.status$,
    this.menuStore.catalog$.pipe(startWith(null)),
    this.query$,
    this.cart.lines$,
    this.cart.totalQuantity$,
    this.cart.pricing$.pipe(
      map((p) => p.subtotalMinor),
      startWith(0),
    ),
  ]).pipe(
    map(([status, catalog, query, lines, cartCount, subtotalMinor]) => {
      const quantities = new Map(lines.map((line) => [line.itemId, line.quantity]));
      const menu = catalog ? toLoadedMenu(catalog, query, quantities) : null;
      return {
        status,
        query,
        menu,
        cartCount,
        subtotalMinor,
        resultsMessage: menu ? describeResults(menu, query) : '',
      };
    }),
  );

  ngOnInit(): void {
    // URL → input (initial load and back/forward), without re-triggering a search.
    this.query$.pipe(takeUntil(this.destroy$)).subscribe(({ term }) => {
      if (term !== this.search.value.trim()) {
        this.search.setValue(term, { emitEvent: false });
      }
    });
    // Input → URL, debounced.
    this.search.valueChanges
      .pipe(
        map((value) => value.trim()),
        debounceTime(this.config.searchDebounceMs),
        distinctUntilChanged(),
        takeUntil(this.destroy$),
      )
      .subscribe((term) => this.updateQuery({ q: term || null }));
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  clearSearch(): void {
    this.search.setValue('');
    this.updateQuery({ q: null });
  }

  clearFilters(): void {
    this.search.setValue('');
    this.updateQuery({ q: null, category: null });
  }

  retry(): void {
    this.menuStore.load();
  }

  addToCart(item: MenuItem): void {
    if (this.cart.add(item)) {
      this.haptics.tap();
      this.notifications.success('Added to cart', item.name);
    }
  }

  changeQuantity(item: MenuItem, quantity: number): void {
    this.cart.setQuantity(item.id, quantity);
  }

  trackBySection(_index: number, section: MenuSection): string {
    return section.category.id;
  }

  trackByItem(_index: number, view: MenuItemView): string {
    return view.item.id;
  }

  trackByIndex(index: number): number {
    return index;
  }

  /**
   * Starting a search adds a history entry (so "back" undoes it); refining or clearing an existing
   * search replaces it (so typing does not flood the history).
   */
  private updateQuery(queryParams: Params): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
      replaceUrl: this.route.snapshot.queryParamMap.has('q'),
    });
  }
}

function toLoadedMenu(
  catalog: Catalog,
  query: MenuQuery,
  quantities: ReadonlyMap<string, number>,
): LoadedMenu {
  const unknownCategory =
    query.categorySlug !== null && !catalog.categories.some((c) => c.slug === query.categorySlug);
  const matches = filterMenuItems(catalog.items, catalog.categories, query);
  const sections = catalog.categories
    .map((category) => ({
      category,
      items: matches
        .filter((item) => item.categoryId === category.id)
        .map((item) => ({ item, quantity: quantities.get(item.id) ?? 0 })),
    }))
    .filter((section) => section.items.length > 0);
  const tabs = catalog.categories.map((category) => ({
    category,
    // The same photo as on the home page.
    image:
      catalog.items.find((item) => item.categoryId === category.id && item.isAvailable)?.image ??
      null,
  }));
  return { tabs, sections, resultCount: matches.length, unknownCategory };
}

/** Screen-reader summary of the current results. */
function describeResults(menu: LoadedMenu, query: MenuQuery): string {
  const dishes = `${menu.resultCount} ${menu.resultCount === 1 ? 'dish' : 'dishes'}`;
  return query.term ? `${dishes} found for “${query.term}”` : `${dishes} shown`;
}
