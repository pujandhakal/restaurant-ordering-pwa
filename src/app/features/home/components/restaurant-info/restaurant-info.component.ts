import { FormStyle, getLocaleDayNames, NgFor, NgIf, TranslationWidth } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  Input,
  LOCALE_ID,
  OnChanges,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Restaurant } from '@domain/models';
import { groupOpeningHours, Shift } from '@domain/utils/opening-hours';
import { MoneyPipe } from '@shared/pipes/money.pipe';
import { TimeOfDayPipe } from '@shared/pipes/time-of-day.pipe';
import { formatDays } from '@shared/utils/format-days';

interface HoursRow {
  readonly days: string;
  readonly shifts: readonly Shift[];
}

/** Address, opening hours, delivery and pickup facts, and contact details. */
@Component({
  selector: 'app-restaurant-info',
  standalone: true,
  imports: [NgFor, NgIf, RouterLink, MoneyPipe, TimeOfDayPipe],
  templateUrl: './restaurant-info.component.html',
  styleUrls: ['./restaurant-info.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RestaurantInfoComponent implements OnChanges {
  @Input() restaurant!: Restaurant;

  hoursRows: readonly HoursRow[] = [];

  private readonly dayNames = getLocaleDayNames(
    inject(LOCALE_ID),
    FormStyle.Format,
    TranslationWidth.Abbreviated,
  );

  /** `tel:` URI with only the characters a dialler understands. */
  get phoneHref(): string {
    return `tel:${this.restaurant.phone.replace(/[^\d+]/g, '')}`;
  }

  ngOnChanges(): void {
    this.hoursRows = groupOpeningHours(this.restaurant.openingHours).map((group) => ({
      days: formatDays(group.days, this.dayNames),
      shifts: group.shifts,
    }));
  }

  trackByDays(_index: number, row: HoursRow): string {
    return row.days;
  }

  trackByShift(_index: number, shift: Shift): string {
    return shift.opens;
  }
}
