import { Routes } from '@angular/router';

import { orderExistsGuard } from './guards/order-exists.guard';
import { OrdersPageComponent } from './pages/orders-page/orders-page.component';
import { ConfirmationPageComponent } from './pages/confirmation-page/confirmation-page.component';

export const ORDER_ROUTES: Routes = [
  {
    path: '',
    title: 'Your orders',
    component: OrdersPageComponent,
  },
  {
    path: ':orderId',
    title: 'Order confirmed',
    canActivate: [orderExistsGuard],
    component: ConfirmationPageComponent,
  },
];
