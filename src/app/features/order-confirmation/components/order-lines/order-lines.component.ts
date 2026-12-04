import { NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { OrderLine } from '@domain/models';
import { MoneyPipe } from '@shared/pipes/money.pipe';

/** The dishes of a placed order, at the prices charged. */
@Component({
  selector: 'app-order-lines',
  standalone: true,
  imports: [NgFor, NgIf, MoneyPipe],
  template: `
    <ul class="lines" data-testid="order-lines">
      <li *ngFor="let line of lines; trackBy: trackByItem" class="lines__line">
        <span class="lines__quantity">{{ line.quantity }} ×</span>
        <span class="lines__name">
          {{ line.name }}
          <small *ngIf="line.note" class="lines__note">{{ line.note }}</small>
        </span>
        <span class="lines__total">{{ line.lineTotalMinor | money }}</span>
      </li>
    </ul>
  `,
  styles: [
    `
      .lines {
        display: flex;
        flex-direction: column;
        gap: var(--space-2);
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .lines__line {
        display: flex;
        gap: var(--space-2);
        align-items: baseline;
      }
      .lines__quantity,
      .lines__total {
        flex: none;
        font-variant-numeric: tabular-nums;
      }
      .lines__quantity {
        color: var(--color-text-muted);
      }
      .lines__name {
        flex: 1;
        min-width: 0;
        overflow-wrap: anywhere;
      }
      .lines__note {
        display: block;
        color: var(--color-text-muted);
        font-style: italic;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderLinesComponent {
  @Input() lines: readonly OrderLine[] = [];

  trackByItem(_index: number, line: OrderLine): string {
    return line.itemId;
  }
}
