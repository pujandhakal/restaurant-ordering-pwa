import { NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  inject,
  Input,
  OnChanges,
} from '@angular/core';
import { CLOCK } from '@core/config/platform.tokens';
import { Restaurant } from '@domain/models';
import { getOpenStatus, OpenStatus } from '@domain/utils/opening-hours';
import { MoneyPipe } from '@shared/pipes/money.pipe';
import { TimeOfDayPipe } from '@shared/pipes/time-of-day.pipe';

/**
 * One line on whether the restaurant is open, e.g. "Open until 10:00 PM · 30–40 min · $2.99 delivery"
 * or "Closed · opens 11:00 AM · order ahead".
 */
@Component({
  selector: 'app-open-status',
  standalone: true,
  imports: [NgIf, MoneyPipe, TimeOfDayPipe],
  templateUrl: './open-status.component.html',
  styleUrls: ['./open-status.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OpenStatusComponent implements OnChanges {
  @Input() restaurant!: Restaurant;
  /** Adds the delivery time and fee while open. */
  @Input() showDelivery = false;

  status: OpenStatus | null = null;

  private readonly clock = inject(CLOCK);

  ngOnChanges(): void {
    this.refresh();
  }

  /** An installed app can stay in the background for hours: check again when it comes back. */
  @HostListener('document:visibilitychange')
  refresh(): void {
    this.status = getOpenStatus(this.restaurant.openingHours, this.clock());
  }
}
