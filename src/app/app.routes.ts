import { Routes } from '@angular/router';

/**
 * Top-level routes. Each feature is lazy-loaded through its own `<feature>.routes.ts`
 * and registered here as its roadmap phase lands (see docs/ROADMAP.md §3.2).
 */
export const APP_ROUTES: Routes = [
  {
    path: '**',
    loadChildren: () =>
      import('@features/not-found/not-found.routes').then((m) => m.NOT_FOUND_ROUTES),
  },
];
