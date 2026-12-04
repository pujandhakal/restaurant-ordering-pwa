import { DOCUMENT, NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  Input,
  OnDestroy,
  OnInit,
} from '@angular/core';

import { MoneyPipe } from '../../pipes/money.pipe';

/** Set on <html> while a bar is shown, so the page end and focused fields stay clear of it. */
export const STICKY_BAR_CLASS = 'has-sticky-bar';
let visibleBars = 0;

/**
 * Bar fixed above the bottom navigation on phones and tablets (hidden from `lg`), showing an amount
 * and the page's main action (projected), e.g. "Total $24.03 [Checkout]".
 */
@Component({
  selector: 'app-sticky-action-bar',
  standalone: true,
  imports: [NgIf, MoneyPipe],
  template: `
    <div class="bar__amount">
      <span class="bar__label">{{ label }}</span>
      <strong>{{ amountMinor | money }}</strong>
      <span *ngIf="hint" class="bar__hint" aria-hidden="true">{{ hint }}</span>
    </div>
    <ng-content></ng-content>
  `,
  styleUrls: ['./sticky-action-bar.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StickyActionBarComponent implements OnInit, OnDestroy {
  @Input() label = 'Total';
  @Input() amountMinor = 0;
  /** Short visual note under the amount (repeated elsewhere on the page for screen readers). */
  @Input() hint = '';

  private readonly root = inject(DOCUMENT).documentElement;

  ngOnInit(): void {
    visibleBars++;
    this.root.classList.add(STICKY_BAR_CLASS);
  }

  ngOnDestroy(): void {
    visibleBars = Math.max(0, visibleBars - 1);
    if (visibleBars === 0) {
      this.root.classList.remove(STICKY_BAR_CLASS);
    }
  }
}
