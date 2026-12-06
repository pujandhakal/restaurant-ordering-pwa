import { NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { formatBadgeCount, NavItem, trackByPath } from '../navigation';

/**
 * Thumb-reachable tab bar for phones and tablets: a floating pill of icon tabs, the current one in a
 * black circle. Hidden from the `lg` breakpoint up.
 */
@Component({
  selector: 'app-bottom-nav',
  standalone: true,
  imports: [NgFor, NgIf, RouterLink, RouterLinkActive],
  templateUrl: './bottom-nav.component.html',
  styleUrls: ['./bottom-nav.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BottomNavComponent {
  @Input() navItems: readonly NavItem[] = [];
  @Input() cartCount = 0;

  readonly trackByPath = trackByPath;

  get tabs(): readonly NavItem[] {
    return this.navItems.filter((item) => item.inBottomNav);
  }

  get cartBadge(): string {
    return formatBadgeCount(this.cartCount);
  }
}
