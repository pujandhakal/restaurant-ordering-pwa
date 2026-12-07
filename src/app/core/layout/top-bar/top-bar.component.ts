import { NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, Input } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';

import { AnchorScrollService } from '../../services/anchor-scroll.service';
import { BackNavigationService } from '../../services/back-navigation.service';
import { BrandLogoComponent } from '../brand-logo/brand-logo.component';
import { formatBadgeCount, NavItem, trackByPath } from '../navigation';
import { ScreenHeaderComponent } from '../screen-header/screen-header.component';

/**
 * Sticky app header. Phones and tablets: the logo, the name of the screen and, on the menu, search.
 * Large screens: the logo, text links, search, the cart and the main calls to action.
 */
@Component({
  selector: 'app-top-bar',
  standalone: true,
  imports: [NgFor, NgIf, RouterLink, RouterLinkActive, BrandLogoComponent, ScreenHeaderComponent],
  templateUrl: './top-bar.component.html',
  styleUrls: ['./top-bar.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TopBarComponent {
  @Input() appName = '';
  @Input() screenName = '';
  /** Shows a back button instead of the logo (phones and tablets); the page to fall back to. */
  @Input() backTo: string | null = null;
  @Input() navItems: readonly NavItem[] = [];
  @Input() cartCount = 0;

  readonly trackByPath = trackByPath;

  private readonly navigation = inject(BackNavigationService);
  private readonly router = inject(Router);
  private readonly anchorScroll = inject(AnchorScrollService);

  get cartBadge(): string {
    return formatBadgeCount(this.cartCount);
  }

  /** Destinations shown as text links (the cart is the basket icon instead). */
  get textLinks(): readonly NavItem[] {
    return this.navItems.filter((item) => item.inTopBar);
  }

  get cartItem(): NavItem | undefined {
    return this.navItems.find((item) => item.showsCartCount);
  }

  /** Clicking "Visit" again after scrolling away: the URL stays the same, so the router does nothing. */
  scrollToSection({ path, fragment }: NavItem): void {
    if (fragment && this.router.url === `${path}#${fragment}`) {
      this.anchorScroll.scrollAgain(fragment);
    }
  }

  goBack(fallback: string): void {
    this.navigation.back(fallback);
  }
}
