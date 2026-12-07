import { NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { BrandLogoComponent } from '../brand-logo/brand-logo.component';
import { formatBadgeCount, NavItem, trackByPath } from '../navigation';

/**
 * Sticky app header: the logo, text links, then search, the cart basket and the main calls to
 * action. The text links and pills show from large screens; phones use the bottom navigation.
 */
@Component({
  selector: 'app-top-bar',
  standalone: true,
  imports: [NgFor, NgIf, RouterLink, RouterLinkActive, BrandLogoComponent],
  templateUrl: './top-bar.component.html',
  styleUrls: ['./top-bar.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TopBarComponent {
  @Input() appName = '';
  @Input() navItems: readonly NavItem[] = [];
  @Input() cartCount = 0;

  readonly trackByPath = trackByPath;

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
}
