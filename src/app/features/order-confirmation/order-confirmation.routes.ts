import { Routes } from '@angular/router';

import { orderExistsGuard } from './guards/order-exists.guard';

export const ORDER_ROUTES: Routes = [
  {
    path: '',
    title: 'Your orders',
    loadComponent: () =>
      import('./pages/orders-page/orders-page.component').then((m) => m.OrdersPageComponent),
  },
  {
    path: ':orderId',
    title: 'Order confirmed',
    canActivate: [orderExistsGuard],
    loadComponent: () =>
      import('./pages/confirmation-page/confirmation-page.component').then(
        (m) => m.ConfirmationPageComponent,
      ),
  },
];
