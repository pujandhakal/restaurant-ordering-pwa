import { NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { formatBadgeCount, NavItem, trackByPath } from '../navigation';

/** Sticky app header. Shows the brand on all sizes and the primary navigation on large screens. */
@Component({
  selector: 'app-top-bar',
  standalone: true,
  imports: [NgFor, NgIf, RouterLink, RouterLinkActive],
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
}
