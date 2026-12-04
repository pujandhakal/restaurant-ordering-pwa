import { DOCUMENT } from '@angular/common';
import { inject, InjectionToken } from '@angular/core';

/** Current time. Injected so time-dependent logic (order times, opening hours) is testable. */
export const CLOCK = new InjectionToken<() => Date>('CLOCK', {
  providedIn: 'root',
  factory: () => () => new Date(),
});

/** Cryptographically strong random bytes, used for order references. */
export const RANDOM_SOURCE = new InjectionToken<(bytes: Uint8Array) => Uint8Array>(
  'RANDOM_SOURCE',
  {
    providedIn: 'root',
    factory: () => {
      const crypto = inject(DOCUMENT).defaultView?.crypto;
      if (!crypto) {
        throw new Error('Web Crypto is not available in this environment.');
      }
      return (bytes: Uint8Array) => crypto.getRandomValues(bytes);
    },
  },
);

/** Reloads the page (for applying an app update). A token, because `location.reload` cannot be mocked. */
export const PAGE_RELOAD = new InjectionToken<() => void>('PAGE_RELOAD', {
  providedIn: 'root',
  factory: () => {
    const location = inject(DOCUMENT).location;
    return () => location.reload();
  },
});
