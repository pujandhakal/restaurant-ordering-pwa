import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { NotificationService, Toast } from '../../services/notification.service';

/**
 * Renders notifications. The container is a permanent polite live region, so new toasts are
 * announced; errors and warnings use `role="alert"` to be announced at once. Focus is never moved.
 */
@Component({
  selector: 'app-toast-host',
  standalone: true,
  imports: [AsyncPipe, NgFor, NgIf],
  templateUrl: './toast-host.component.html',
  styleUrls: ['./toast-host.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToastHostComponent {
  readonly notifications = inject(NotificationService);
  readonly toasts$ = this.notifications.toasts$;

  trackById(_index: number, toast: Toast): number {
    return toast.id;
  }
}
