import { Routes } from '@angular/router';

import { itemTitleResolver } from './item-title.resolver';
import { MenuPageComponent } from './pages/menu-page/menu-page.component';
import { ItemDetailPageComponent } from './pages/item-detail-page/item-detail-page.component';

export const MENU_ROUTES: Routes = [
  {
    path: '',
    title: 'Menu',
    component: MenuPageComponent,
  },
  {
    path: ':itemSlug',
    title: itemTitleResolver,
    component: ItemDetailPageComponent,
  },
];
