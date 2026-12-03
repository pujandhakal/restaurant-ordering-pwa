import { TestBed } from '@angular/core/testing';
import { LoggerService } from '@core/services/logger.service';
import { makeCatalog } from '@testing/catalog.fixture';
import { firstValueFrom, of, Subject, throwError } from 'rxjs';

import { Catalog } from '../models';
import { MenuRepository } from '../repositories/menu.repository';
import { LoadStatus, MenuStore } from './menu.store';

describe('MenuStore', () => {
  let repository: { getCatalog: jasmine.Spy };
  let logger: jasmine.SpyObj<LoggerService>;
  let store: MenuStore;

  const statuses = (): LoadStatus[] => {
    const seen: LoadStatus[] = [];
    store.status$.subscribe((s) => seen.push(s));
    return seen;
  };

  beforeEach(() => {
    repository = { getCatalog: jasmine.createSpy('getCatalog').and.returnValue(of(makeCatalog())) };
    logger = jasmine.createSpyObj<LoggerService>('LoggerService', [
      'error',
      'warn',
      'info',
      'debug',
    ]);
    TestBed.configureTestingModule({
      providers: [
        { provide: MenuRepository, useValue: repository },
        { provide: LoggerService, useValue: logger },
      ],
    });
    store = TestBed.inject(MenuStore);
  });

  it('should start idle with no catalogue', () => {
    expect(statuses()).toEqual(['idle']);
    expect(store.currentCatalog).toBeNull();
  });

  it('should load the catalogue once, however often load() is called', async () => {
    store.load();
    store.load();

    expect(repository.getCatalog).toHaveBeenCalledTimes(1);
    expect(statuses()).toEqual(['loaded']);
    expect((await firstValueFrom(store.restaurant$)).name).toBe('Test Kitchen');
    expect((await firstValueFrom(store.categories$)).length).toBe(2);
    expect((await firstValueFrom(store.items$)).length).toBe(4);
    expect((await firstValueFrom(store.itemsById$)).get('item-2')?.name).toBe('Pepperoni');
    expect(store.currentCatalog).not.toBeNull();
  });

  it('should list only available, popular items as popular', async () => {
    store.load();

    const popular = await firstValueFrom(store.popularItems$);

    expect(popular.map((i) => i.id)).toEqual(['item-1', 'item-3']);
  });

  it('should find items and categories by slug', async () => {
    store.load();

    expect((await firstValueFrom(store.selectItemBySlug('pepperoni')))?.id).toBe('item-2');
    expect(await firstValueFrom(store.selectItemBySlug('missing'))).toBeNull();
    expect((await firstValueFrom(store.selectCategoryBySlug('drinks')))?.id).toBe('cat-b');
    expect(await firstValueFrom(store.selectCategoryBySlug('missing'))).toBeNull();
  });

  it('should record a load failure and recover on retry', () => {
    repository.getCatalog.and.returnValues(
      throwError(() => new Error('offline')),
      of(makeCatalog()),
    );

    store.load();
    expect(statuses()).toEqual(['error']);
    expect(logger.error).toHaveBeenCalled();

    store.load();
    expect(statuses()).toEqual(['loaded']);
  });

  it('should reload on demand but not while a load is in flight', () => {
    const pending = new Subject<Catalog>();
    repository.getCatalog.and.returnValue(pending);

    store.load();
    store.reload();
    expect(repository.getCatalog).toHaveBeenCalledTimes(1);
    expect(statuses()).toEqual(['loading']);

    pending.next(makeCatalog());
    repository.getCatalog.and.returnValue(of(makeCatalog()));
    store.reload();
    expect(repository.getCatalog).toHaveBeenCalledTimes(2);
  });
});
