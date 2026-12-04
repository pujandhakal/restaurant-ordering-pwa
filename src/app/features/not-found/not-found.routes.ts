import { Routes } from '@angular/router';
import { NotFoundPageComponent } from './pages/not-found-page/not-found-page.component';

export const NOT_FOUND_ROUTES: Routes = [
  {
    path: '',
    title: 'Page not found',
    component: NotFoundPageComponent,
  },
];
