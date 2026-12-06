import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';
import { distinctUntilChanged, fromEvent, map, Observable, of, shareReplay, startWith } from 'rxjs';

/** Same value as the `lg` breakpoint in styles/abstracts/_breakpoints.scss. */
export const DESKTOP_MEDIA_QUERY = '(min-width: 992px)';

/**
 * Viewport size class, for the few places where phones and desktops get different content (not just
 * different styling). Hot and replayed.
 */
@Injectable({ providedIn: 'root' })
export class ViewportService {
  readonly isDesktop$: Observable<boolean>;

  constructor() {
    const query = inject(DOCUMENT).defaultView?.matchMedia?.(DESKTOP_MEDIA_QUERY);

    this.isDesktop$ = query
      ? fromEvent<MediaQueryListEvent>(query, 'change').pipe(
          map((event) => event.matches),
          startWith(query.matches),
          distinctUntilChanged(),
          shareReplay({ bufferSize: 1, refCount: true }),
        )
      : of(true);
  }
}
