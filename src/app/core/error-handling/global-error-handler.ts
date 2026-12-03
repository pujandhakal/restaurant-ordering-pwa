import { ErrorHandler, inject, Injectable, Injector, NgZone } from '@angular/core';

import { LoggerService } from '../services/logger.service';
import { NotificationService } from '../services/notification.service';

/** Minimum gap between user-facing error toasts, so a burst of errors shows only one. */
export const ERROR_TOAST_THROTTLE_MS = 4000;

const CHUNK_LOAD_ERROR = /ChunkLoadError|Loading chunk [\w-]+ failed/i;

/**
 * Catches every unhandled error: logs it for developers and shows a friendly, throttled message
 * to users (engineering_requirement §13). Dependencies are resolved lazily, because ErrorHandler
 * is created before most of the application.
 */
@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private readonly injector = inject(Injector);
  private lastToastAt = Number.NEGATIVE_INFINITY;

  handleError(error: unknown): void {
    this.injector.get(LoggerService).error('Unhandled error', error);

    const now = Date.now();
    if (now - this.lastToastAt < ERROR_TOAST_THROTTLE_MS) {
      return;
    }
    this.lastToastAt = now;

    const notifications = this.injector.get(NotificationService);
    const isStaleBuild = CHUNK_LOAD_ERROR.test(this.describe(error));

    this.injector
      .get(NgZone)
      .run(() =>
        isStaleBuild
          ? notifications.warn('A new version is available', 'Please reload the app to continue.')
          : notifications.error(
              'Something went wrong',
              'Please try again. If it keeps happening, reload the app.',
            ),
      );
  }

  private describe(error: unknown): string {
    if (error instanceof Error) {
      return `${error.name}: ${error.message}`;
    }
    return String(error);
  }
}
