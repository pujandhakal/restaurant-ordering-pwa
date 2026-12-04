import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, convertToParamMap, RouterStateSnapshot } from '@angular/router';
import { MenuRepository } from '@domain/repositories/menu.repository';
import { MenuStore } from '@domain/state/menu.store';
import { makeCatalog } from '@testing/catalog.fixture';
import { firstValueFrom, isObservable, Observable, of, throwError } from 'rxjs';

import { ITEM_NOT_FOUND_TITLE, itemTitleResolver } from './item-title.resolver';

describe('itemTitleResolver', () => {
  function resolve(slug: string, catalog: Observable<unknown>): Promise<string> {
    TestBed.configureTestingModule({
      providers: [{ provide: MenuRepository, useValue: { getCatalog: () => catalog } }],
    });
    TestBed.inject(MenuStore).load();
    const route = { paramMap: convertToParamMap({ itemSlug: slug }) } as ActivatedRouteSnapshot;
    const result = TestBed.runInInjectionContext(() =>
      itemTitleResolver(route, {} as RouterStateSnapshot),
    );
    return isObservable(result) ? firstValueFrom(result) : Promise.resolve(result as string);
  }

  it('should use the dish name', async () => {
    expect(await resolve('pepperoni', of(makeCatalog()))).toBe('Pepperoni');
  });

  it('should fall back for unknown dishes', async () => {
    expect(await resolve('nope', of(makeCatalog()))).toBe(ITEM_NOT_FOUND_TITLE);
  });

  it('should not block navigation when the menu fails to load', async () => {
    expect(
      await resolve(
        'pepperoni',
        throwError(() => new Error('offline')),
      ),
    ).toBe('Menu');
  });
});
