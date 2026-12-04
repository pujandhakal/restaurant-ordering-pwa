import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { MenuStore } from '@domain/state/menu.store';
import { filter, map, of, switchMap, take } from 'rxjs';

export const ITEM_NOT_FOUND_TITLE = 'Dish not found';

/** Document title for an item page: the dish name once the catalogue has loaded. Never blocks on a failed load. */
export const itemTitleResolver: ResolveFn<string> = (route) => {
  const menu = inject(MenuStore);
  const slug = route.paramMap.get('itemSlug') ?? '';
  return menu.status$.pipe(
    filter((status) => status === 'loaded' || status === 'error'),
    take(1),
    switchMap((status) =>
      status === 'loaded'
        ? menu.selectItemBySlug(slug).pipe(
            take(1),
            map((item) => item?.name ?? ITEM_NOT_FOUND_TITLE),
          )
        : of('Menu'),
    ),
  );
};
