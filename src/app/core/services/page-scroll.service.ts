import { DOCUMENT } from '@angular/common';
import { inject, Injectable, NgZone } from '@angular/core';

/** On <html> while the page is scrolled away from its top. */
export const SCROLLED_CLASS = 'app-scrolled';

/**
 * Tells CSS whether the page is scrolled: the app bars then cover the content that passes below them.
 * A class on <html>, so nothing is re-rendered while scrolling.
 */
@Injectable({ providedIn: 'root' })
export class PageScrollService {
  private readonly document = inject(DOCUMENT);
  private readonly zone = inject(NgZone);

  /** Starts tracking. Returns a function that stops it. */
  connect(): () => void {
    const window = this.document.defaultView;
    if (!window) {
      return () => undefined;
    }
    const { classList } = this.document.documentElement;
    const update = (): void => void classList.toggle(SCROLLED_CLASS, window.scrollY > 0);
    this.zone.runOutsideAngular(() => window.addEventListener('scroll', update, { passive: true }));
    update();

    return () => {
      window.removeEventListener('scroll', update);
      classList.remove(SCROLLED_CLASS);
    };
  }
}
