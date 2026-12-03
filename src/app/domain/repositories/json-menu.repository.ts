import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { APP_CONFIG } from '@core/config/app-config';
import { LoggerService } from '@core/services/logger.service';
import { forkJoin, map, Observable } from 'rxjs';

import { Catalog, Category, MenuItem } from '../models';
import { MenuRepository } from './menu.repository';
import { isCategory, isMenuItem, isRestaurant } from '../utils/model-guards';
import { Guard } from '../utils/type-guards';

/** Thrown when the catalogue JSON cannot be used at all (for example, a malformed restaurant file). */
export class CatalogDataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CatalogDataError';
  }
}

/**
 * Loads the catalogue from the static JSON files in `assets/data` (no backend required).
 * The service worker prefetches these files, so the menu also works offline.
 *
 * Data is validated at the boundary: a malformed restaurant record is fatal; malformed categories
 * or items are skipped with a warning, so one bad record cannot take the whole menu down.
 */
@Injectable()
export class JsonMenuRepository extends MenuRepository {
  private readonly http = inject(HttpClient);
  private readonly logger = inject(LoggerService);
  private readonly baseUrl = inject(APP_CONFIG).dataUrl;

  getCatalog(): Observable<Catalog> {
    return forkJoin({
      restaurant: this.http.get<unknown>(`${this.baseUrl}/restaurant.json`),
      categories: this.http.get<unknown>(`${this.baseUrl}/categories.json`),
      items: this.http.get<unknown>(`${this.baseUrl}/menu-items.json`),
    }).pipe(map((raw) => this.toCatalog(raw.restaurant, raw.categories, raw.items)));
  }

  private toCatalog(rawRestaurant: unknown, rawCategories: unknown, rawItems: unknown): Catalog {
    if (!isRestaurant(rawRestaurant)) {
      throw new CatalogDataError('restaurant.json is missing or malformed.');
    }
    const categories = this.validList('categories', rawCategories, isCategory);
    const categoryIds = new Set(categories.map((c) => c.id));
    const items = this.validList('menu-items', rawItems, isMenuItem).filter((item) => {
      const known = categoryIds.has(item.categoryId);
      if (!known) {
        this.logger.warn(`Skipping menu item "${item.id}": unknown category "${item.categoryId}".`);
      }
      return known;
    });
    const usedCategoryIds = new Set(items.map((item) => item.categoryId));

    return {
      restaurant: rawRestaurant,
      categories: categories
        .filter((c) => usedCategoryIds.has(c.id))
        .sort((a, b) => a.sortOrder - b.sortOrder),
      items: this.unique(items),
    };
  }

  private validList<T extends Category | MenuItem>(
    name: string,
    raw: unknown,
    guard: Guard<T>,
  ): T[] {
    if (!Array.isArray(raw)) {
      throw new CatalogDataError(`${name}.json must contain an array.`);
    }
    const valid = raw.filter((entry): entry is T => guard(entry));
    if (valid.length < raw.length) {
      this.logger.warn(`Skipped ${raw.length - valid.length} malformed record(s) in ${name}.json.`);
    }
    return valid;
  }

  /** Drops items whose id or slug repeats an earlier item (ids and slugs must be unique). */
  private unique(items: MenuItem[]): MenuItem[] {
    const seen = new Set<string>();
    return items.filter((item) => {
      const duplicate = seen.has(item.id) || seen.has(`slug:${item.slug}`);
      if (duplicate) {
        this.logger.warn(`Skipping duplicate menu item "${item.id}".`);
        return false;
      }
      seen.add(item.id).add(`slug:${item.slug}`);
      return true;
    });
  }
}
