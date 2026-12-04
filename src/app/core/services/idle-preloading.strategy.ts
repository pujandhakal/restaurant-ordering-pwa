import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';
import { PreloadingStrategy, Route } from '@angular/router';
import { Observable, switchMap, timer } from 'rxjs';

/** Longest wait for an idle moment before preloading anyway. */
const IDLE_TIMEOUT_MS = 3000;
/** Grace period after the first page, so preloading never competes with its rendering. */
const START_DELAY_MS = 1500;

/**
 * Preloads every lazy route, like `PreloadAllModules`, but only once the first page has rendered
 * and the browser is idle. Navigation stays instant without slowing the first visit on low-end
 * phones (loading all chunks at once blocked the main thread for ~0.5 s at 4x CPU slowdown).
 */
@Injectable({ providedIn: 'root' })
export class IdlePreloadingStrategy implements PreloadingStrategy {
  private readonly window = inject(DOCUMENT).defaultView;

  preload(_route: Route, load: () => Observable<unknown>): Observable<unknown> {
    return timer(START_DELAY_MS).pipe(
      switchMap(() => this.whenIdle()),
      switchMap(() => load()),
    );
  }

  private whenIdle(): Observable<void> {
    return new Observable<void>((subscriber) => {
      const win = this.window;
      if (win && 'requestIdleCallback' in win) {
        const id = win.requestIdleCallback(
          () => {
            subscriber.next();
            subscriber.complete();
          },
          { timeout: IDLE_TIMEOUT_MS },
        );
        return () => win.cancelIdleCallback(id);
      }
      // Safari has no requestIdleCallback: the start delay is the only wait.
      subscriber.next();
      subscriber.complete();
      return undefined;
    });
  }
}
