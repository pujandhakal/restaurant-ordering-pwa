import { Routes } from '@angular/router';
import { CreditsPageComponent } from './pages/credits-page/credits-page.component';

export const CREDITS_ROUTES: Routes = [
  {
    path: '',
    title: 'Image credits',
    component: CreditsPageComponent,
  },
];
