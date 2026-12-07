import { DOCUMENT, ViewportScroller } from '@angular/common';
import { inject, Injectable } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter, Subscription } from 'rxjs';

/** On <html> while the router's next scroll should glide (see _reset.scss). */
export const SMOOTH_SCROLL_CLASS = 'app-smooth-scroll';

/**
 * Makes links to a section of a page (`/#visit`) glide there and stop below the sticky header. The
 * router does the scrolling; page changes, the back button and the first load stay instant.
 */
@Injectable({ providedIn: 'root' })
export class AnchorScrollService {
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);
  private readonly scroller = inject(ViewportScroller);
  private path = '';

  /** Starts following navigations. Unsubscribe to stop. */
  connect(): Subscription {
    const root = this.document.documentElement;
    const window = this.document.defaultView;
    this.scroller.setOffset(() => [
      0,
      parseFloat(window?.getComputedStyle(root).scrollPaddingTop ?? '') || 0,
    ]);

    // The router scrolls just after NavigationEnd.
    return this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(({ id, urlAfterRedirects }) => {
        const [path, anchor] = urlAfterRedirects.split('#');
        const isNewPage = path !== this.path;
        this.path = path;
        const isLink = id > 1 && this.router.getCurrentNavigation()?.trigger !== 'popstate';

        root.classList.remove(SMOOTH_SCROLL_CLASS);
        if (anchor && isLink) {
          if (isNewPage) {
            this.scroller.scrollToPosition([0, 0]); // glide from the top of the new page
          }
          root.classList.add(SMOOTH_SCROLL_CLASS);
        }
      });
  }

  /** For a link to the URL that is already open: the router ignores those. */
  scrollAgain(anchor: string): void {
    this.document.documentElement.classList.add(SMOOTH_SCROLL_CLASS);
    this.scroller.scrollToAnchor(anchor);
  }
}
