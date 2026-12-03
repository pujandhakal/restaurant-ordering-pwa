import { inject, Injectable } from '@angular/core';
import { LoggerService } from '@core/services/logger.service';
import { filter, map, Observable, shareReplay, take } from 'rxjs';

import { Catalog, Category, MenuItem, Restaurant } from '../models';
import { MenuRepository } from '../repositories/menu.repository';
import { Store } from './store';

export type LoadStatus = 'idle' | 'loading' | 'loaded' | 'error';

interface MenuState {
  readonly status: LoadStatus;
  readonly catalog: Catalog | null;
}

const share = <T>(source: Observable<T>): Observable<T> =>
  source.pipe(shareReplay({ bufferSize: 1, refCount: true }));

/** Read-only catalogue state: restaurant, categories and menu items, loaded once per session. */
@Injectable({ providedIn: 'root' })
export class MenuStore extends Store<MenuState> {
  private readonly repository = inject(MenuRepository);
  private readonly logger = inject(LoggerService);

  readonly status$ = this.select((s) => s.status);
  /** Emits once the catalogue is loaded (never emits `null`). */
  readonly catalog$: Observable<Catalog> = this.select((s) => s.catalog).pipe(
    filter((catalog): catalog is Catalog => catalog !== null),
  );
  readonly restaurant$: Observable<Restaurant> = share(
    this.catalog$.pipe(map((c) => c.restaurant)),
  );
  readonly categories$: Observable<readonly Category[]> = share(
    this.catalog$.pipe(map((c) => c.categories)),
  );
  readonly items$: Observable<readonly MenuItem[]> = share(this.catalog$.pipe(map((c) => c.items)));
  readonly itemsById$: Observable<ReadonlyMap<string, MenuItem>> = share(
    this.items$.pipe(map((items) => new Map(items.map((item) => [item.id, item])))),
  );
  /** Available items tagged `popular`, in menu order. */
  readonly popularItems$: Observable<readonly MenuItem[]> = share(
    this.items$.pipe(
      map((items) => items.filter((i) => i.isAvailable && i.tags.includes('popular'))),
    ),
  );

  constructor() {
    super({ status: 'idle', catalog: null });
  }

  /** The loaded catalogue, or `null` if it has not loaded yet. */
  get currentCatalog(): Catalog | null {
    return this.snapshot.catalog;
  }

  /** Loads the catalogue unless it is already loaded or loading. Safe to call repeatedly. */
  load(): void {
    if (this.snapshot.status === 'idle' || this.snapshot.status === 'error') {
      this.fetch();
    }
  }

  /** Forces a fresh load (for "Try again" after an error). */
  reload(): void {
    if (this.snapshot.status !== 'loading') {
      this.fetch();
    }
  }

  selectItemBySlug(slug: string): Observable<MenuItem | null> {
    return this.items$.pipe(map((items) => items.find((i) => i.slug === slug) ?? null));
  }

  selectCategoryBySlug(slug: string): Observable<Category | null> {
    return this.categories$.pipe(
      map((categories) => categories.find((c) => c.slug === slug) ?? null),
    );
  }

  private fetch(): void {
    this.setState((s) => ({ ...s, status: 'loading' }));
    this.repository
      .getCatalog()
      .pipe(take(1))
      .subscribe({
        next: (catalog) => this.setState(() => ({ status: 'loaded', catalog })),
        error: (error: unknown) => {
          this.logger.error('Failed to load the menu catalogue.', error);
          this.setState((s) => ({ ...s, status: 'error' }));
        },
      });
  }
}
