import { Routes } from '@angular/router';

import { itemTitleResolver } from './item-title.resolver';

export const MENU_ROUTES: Routes = [
  {
    path: '',
    title: 'Menu',
    loadComponent: () =>
      import('./pages/menu-page/menu-page.component').then((m) => m.MenuPageComponent),
  },
  {
    path: ':itemSlug',
    title: itemTitleResolver,
    loadComponent: () =>
      import('./pages/item-detail-page/item-detail-page.component').then(
        (m) => m.ItemDetailPageComponent,
      ),
  },
];
