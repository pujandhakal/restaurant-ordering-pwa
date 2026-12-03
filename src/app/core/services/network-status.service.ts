import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';
import {
  distinctUntilChanged,
  fromEvent,
  map,
  merge,
  Observable,
  of,
  shareReplay,
  startWith,
} from 'rxjs';

/** Online/offline state of the browser, as a hot, replayed stream. */
@Injectable({ providedIn: 'root' })
export class NetworkStatusService {
  readonly isOnline$: Observable<boolean>;

  constructor() {
    const win = inject(DOCUMENT).defaultView;

    this.isOnline$ = win
      ? merge(
          fromEvent(win, 'online').pipe(map(() => true)),
          fromEvent(win, 'offline').pipe(map(() => false)),
        ).pipe(
          startWith(win.navigator.onLine),
          distinctUntilChanged(),
          shareReplay({ bufferSize: 1, refCount: true }),
        )
      : of(true);
  }
}
