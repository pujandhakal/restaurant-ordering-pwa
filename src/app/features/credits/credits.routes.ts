import { Routes } from '@angular/router';

export const CREDITS_ROUTES: Routes = [
  {
    path: '',
    title: 'Image credits',
    loadComponent: () =>
      import('./pages/credits-page/credits-page.component').then((m) => m.CreditsPageComponent),
  },
];
