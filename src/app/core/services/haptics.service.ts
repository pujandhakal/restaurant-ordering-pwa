import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';

/** Vibration length for a light "tap" confirmation, in milliseconds. */
const TAP_MS = 12;

/**
 * Light haptic feedback on supporting devices (mostly Android). Skipped when the user prefers
 * reduced motion, and a no-op where the Vibration API is unavailable (e.g. iOS Safari, desktop).
 */
@Injectable({ providedIn: 'root' })
export class HapticsService {
  private readonly window = inject(DOCUMENT).defaultView;

  tap(): void {
    const reduceMotion = this.window?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reduceMotion && typeof this.window?.navigator.vibrate === 'function') {
      this.window.navigator.vibrate(TAP_MS);
    }
  }
}
