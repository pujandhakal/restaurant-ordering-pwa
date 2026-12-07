import { AsyncPipe, NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  OnDestroy,
  OnInit,
  ViewChild,
} from '@angular/core';
import { ActivatedRouteSnapshot, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import {
  distinctUntilChanged,
  filter,
  map,
  Observable,
  skip,
  startWith,
  Subject,
  Subscription,
  takeUntil,
} from 'rxjs';

import { APP_CONFIG } from '../../config/app-config';
import { AnchorScrollService } from '../../services/anchor-scroll.service';
import { NetworkStatusService } from '../../services/network-status.service';
import { PageScrollService } from '../../services/page-scroll.service';
import { BottomNavComponent } from '../bottom-nav/bottom-nav.component';
import { CART_ITEM_COUNT } from '../cart-count.token';
import { PRIMARY_NAV } from '../navigation';
import { OfflineBannerComponent } from '../offline-banner/offline-banner.component';
import { SiteFooterComponent } from '../site-footer/site-footer.component';
import { ToastHostComponent } from '../toast-host/toast-host.component';
import { TopBarComponent } from '../top-bar/top-bar.component';

export const PAGE_ANIMATION_CLASS = 'shell__main--animated';

/**
 * Application frame: skip link, header, routed content, mobile bottom navigation and toasts.
 * Moves focus to the main landmark after each navigation so screen-reader users land on new content.
 */
@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [
    AsyncPipe,
    NgIf,
    RouterOutlet,
    TopBarComponent,
    BottomNavComponent,
    OfflineBannerComponent,
    SiteFooterComponent,
    ToastHostComponent,
  ],
  templateUrl: './shell.component.html',
  styleUrls: ['./shell.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShellComponent implements OnInit, OnDestroy {
  @ViewChild('main', { static: true }) private readonly mainRef?: ElementRef<HTMLElement>;

  readonly appName = inject(APP_CONFIG).appName;
  readonly navItems = PRIMARY_NAV;
  readonly isOnline$ = inject(NetworkStatusService).isOnline$;
  readonly cartCount$ = inject(CART_ITEM_COUNT);

  private readonly router = inject(Router);
  private readonly pageScroll = inject(PageScrollService);
  private readonly anchorScroll = inject(AnchorScrollService);
  private readonly destroy$ = new Subject<void>();
  private disconnectPageScroll?: () => void;
  private anchorScrolling?: Subscription;

  /** The home page brings its own header on phones and tablets, so the top bar hides there. */
  readonly isHome$: Observable<boolean> = this.router.events.pipe(
    filter((event): event is NavigationEnd => event instanceof NavigationEnd),
    map((event) => event.urlAfterRedirects),
    startWith(this.router.url),
    map((url) => url.split(/[?#]/)[0] === '/'),
    distinctUntilChanged(),
  );

  /** Name of the current screen, for the app bar: the route's `data.screenName`, or else its title. */
  readonly screenName$: Observable<string> = this.router.events.pipe(
    filter((event) => event instanceof NavigationEnd),
    startWith(null),
    map(() => this.currentRoute.data['screenName'] ?? this.currentRoute.title ?? ''),
    distinctUntilChanged(),
  );

  /**
   * Set (the route's `data.backTo`) on screens that show a back button instead of the logo: where it
   * leads when there is no earlier page in the app.
   */
  readonly backTo$: Observable<string | null> = this.router.events.pipe(
    filter((event) => event instanceof NavigationEnd),
    startWith(null),
    map(() => this.currentRoute.data['backTo'] ?? null),
    distinctUntilChanged(),
  );

  private get currentRoute(): ActivatedRouteSnapshot {
    let route = this.router.routerState.snapshot.root;
    while (route.firstChild) {
      route = route.firstChild;
    }
    return route;
  }

  ngOnInit(): void {
    this.disconnectPageScroll = this.pageScroll.connect();
    this.anchorScrolling = this.anchorScroll.connect();

    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        // Only a new page moves focus: query-param updates (search, filters) must not steal it.
        map((event) => event.urlAfterRedirects.split(/[?#]/)[0]),
        distinctUntilChanged(),
        skip(1), // keep the browser's default focus on the initial page load
        takeUntil(this.destroy$),
      )
      .subscribe(() => {
        // Pages fade in only after the first one: on the initial load the animation would hold
        // back the first paint of the content (the LCP).
        this.mainRef?.nativeElement.classList.add(PAGE_ANIMATION_CLASS);
        this.focusMain();
      });
  }

  ngOnDestroy(): void {
    this.disconnectPageScroll?.();
    this.anchorScrolling?.unsubscribe();
    this.destroy$.next();
    this.destroy$.complete();
  }

  /** Skip link handler. A plain `#main-content` href would trigger a router navigation under `<base href="/">`. */
  skipToContent(event: Event): void {
    event.preventDefault();
    this.focusMain();
  }

  private focusMain(): void {
    this.mainRef?.nativeElement.focus({ preventScroll: true });
  }
}
