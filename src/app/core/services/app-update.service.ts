import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';
import { SwUpdate, VersionEvent, VersionReadyEvent } from '@angular/service-worker';
import { filter, fromEvent } from 'rxjs';

import { PAGE_RELOAD } from '../config/platform.tokens';
import { LoggerService } from './logger.service';
import { NotificationService } from './notification.service';

/**
 * Service worker updates. A new version is never applied on its own (it could interrupt checkout):
 * a toast offers "Reload" instead. Also recovers from a broken cache (`unrecoverable`).
 */
@Injectable({ providedIn: 'root' })
export class AppUpdateService {
  private readonly updates = inject(SwUpdate);
  private readonly notifications = inject(NotificationService);
  private readonly logger = inject(LoggerService);
  private readonly document = inject(DOCUMENT);
  private readonly reload = inject(PAGE_RELOAD);
  private started = false;

  /** Starts listening. Safe to call more than once; does nothing without a service worker. */
  start(): void {
    if (this.started || !this.updates.isEnabled) {
      return;
    }
    this.started = true;

    this.updates.versionUpdates.subscribe((event) => this.onVersionEvent(event));

    this.updates.unrecoverable.subscribe((event) => {
      this.logger.error('Service worker is in an unrecoverable state', event.reason);
      this.notifications.error(
        'Please reload the app',
        'Part of the app could not be loaded. Your cart is saved.',
        { label: 'Reload', run: () => this.reload(), sticky: true },
      );
    });

    // The service worker checks on every app start; also check when someone returns to an open tab.
    fromEvent(this.document, 'visibilitychange')
      .pipe(filter(() => this.document.visibilityState === 'visible'))
      .subscribe(() => this.checkForUpdate());
  }

  private onVersionEvent(event: VersionEvent): void {
    if (isVersionReady(event)) {
      this.notifications.info(
        'A new version is available',
        'Reload to update. Your cart is saved.',
        {
          label: 'Reload',
          run: () => this.reload(),
          sticky: true,
        },
      );
    } else if (event.type === 'VERSION_INSTALLATION_FAILED') {
      this.logger.warn('Could not install the new app version', event.error);
    }
  }

  private checkForUpdate(): void {
    this.updates.checkForUpdate().catch((error: unknown) => {
      this.logger.warn('Update check failed', error);
    });
  }
}

function isVersionReady(event: VersionEvent): event is VersionReadyEvent {
  return event.type === 'VERSION_READY';
}
