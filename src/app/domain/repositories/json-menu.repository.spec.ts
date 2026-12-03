import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { LoggerService } from '@core/services/logger.service';
import { makeItem, TEST_CATEGORIES, TEST_RESTAURANT } from '@testing/catalog.fixture';

import { Catalog } from '../models';
import { CatalogDataError, JsonMenuRepository } from './json-menu.repository';

describe('JsonMenuRepository', () => {
  let repository: JsonMenuRepository;
  let http: HttpTestingController;
  let logger: jasmine.SpyObj<LoggerService>;

  beforeEach(() => {
    logger = jasmine.createSpyObj<LoggerService>('LoggerService', [
      'warn',
      'error',
      'info',
      'debug',
    ]);
    TestBed.configureTestingModule({
      providers: [
        JsonMenuRepository,
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: LoggerService, useValue: logger },
      ],
    });
    repository = TestBed.inject(JsonMenuRepository);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  type Body = object | null;

  function respond(restaurant: Body, categories: Body, items: Body): void {
    http.expectOne('assets/data/restaurant.json').flush(restaurant);
    http.expectOne('assets/data/categories.json').flush(categories);
    http.expectOne('assets/data/menu-items.json').flush(items);
  }

  it('should load, validate and sort the catalogue', () => {
    let catalog: Catalog | undefined;
    repository.getCatalog().subscribe((c) => (catalog = c));

    respond(TEST_RESTAURANT, [...TEST_CATEGORIES].reverse(), [
      makeItem(),
      makeItem({ id: 'item-2', slug: 'cola', categoryId: 'cat-b' }),
    ]);

    expect(catalog?.restaurant.name).toBe('Test Kitchen');
    expect(catalog?.categories.map((c) => c.slug)).toEqual(['pizza', 'drinks']);
    expect(catalog?.items.length).toBe(2);
  });

  it('should drop categories that have no items', () => {
    let catalog: Catalog | undefined;
    repository.getCatalog().subscribe((c) => (catalog = c));

    respond(TEST_RESTAURANT, TEST_CATEGORIES, [makeItem()]);

    expect(catalog?.categories.map((c) => c.id)).toEqual(['cat-a']);
  });

  it('should skip malformed, orphaned and duplicate items with a warning', () => {
    let catalog: Catalog | undefined;
    repository.getCatalog().subscribe((c) => (catalog = c));

    respond(TEST_RESTAURANT, TEST_CATEGORIES, [
      makeItem(),
      { ...makeItem({ id: 'bad' }), priceMinor: -5 },
      makeItem({ id: 'orphan', slug: 'orphan', categoryId: 'cat-missing' }),
      makeItem({ id: 'item-1', slug: 'duplicate-id' }),
      makeItem({ id: 'item-9', slug: 'margherita' }),
    ]);

    expect(catalog?.items.map((i) => i.id)).toEqual(['item-1']);
    expect(logger.warn).toHaveBeenCalledTimes(4);
  });

  it('should fail when the restaurant record is malformed', () => {
    let error: unknown;
    repository.getCatalog().subscribe({ error: (e) => (error = e) });

    respond({ name: 'No id' }, TEST_CATEGORIES, [makeItem()]);

    expect(error).toEqual(jasmine.any(CatalogDataError));
  });

  it('should fail when a list file is not an array', () => {
    let error: unknown;
    repository.getCatalog().subscribe({ error: (e) => (error = e) });

    respond(TEST_RESTAURANT, { categories: [] }, [makeItem()]);

    expect(error).toEqual(jasmine.any(CatalogDataError));
    expect((error as Error).message).toContain('categories');
  });
});
