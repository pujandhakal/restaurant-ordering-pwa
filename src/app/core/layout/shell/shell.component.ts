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
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { ToastModule } from 'primeng/toast';
import { distinctUntilChanged, filter, map, skip, Subject, takeUntil } from 'rxjs';

import { APP_CONFIG } from '../../config/app-config';
import { NetworkStatusService } from '../../services/network-status.service';
import { NotificationService } from '../../services/notification.service';
import { BottomNavComponent } from '../bottom-nav/bottom-nav.component';
import { CART_ITEM_COUNT } from '../cart-count.token';
import { PRIMARY_NAV } from '../navigation';
import { OfflineBannerComponent } from '../offline-banner/offline-banner.component';
import { SiteFooterComponent } from '../site-footer/site-footer.component';
import { TopBarComponent } from '../top-bar/top-bar.component';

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
    ToastModule,
    TopBarComponent,
    BottomNavComponent,
    OfflineBannerComponent,
    SiteFooterComponent,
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
  readonly notifications = inject(NotificationService);
  /** Toasts span the screen width (with gutters) on small phones. */
  readonly toastBreakpoints = {
    // `top-center` centres with translateX(-50%); undo it when pinning the toast to the edges.
    '575px': { width: 'calc(100% - 1.5rem)', left: '0.75rem', right: '0.75rem', transform: 'none' },
  };

  private readonly router = inject(Router);
  private readonly destroy$ = new Subject<void>();

  ngOnInit(): void {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        // Only a new page moves focus: query-param updates (search, filters) must not steal it.
        map((event) => event.urlAfterRedirects.split(/[?#]/)[0]),
        distinctUntilChanged(),
        skip(1), // keep the browser's default focus on the initial page load
        takeUntil(this.destroy$),
      )
      .subscribe(() => this.focusMain());
  }

  ngOnDestroy(): void {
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
