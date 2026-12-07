import { FormStyle, getLocaleDayNames, NgFor, NgIf, TranslationWidth } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  Input,
  LOCALE_ID,
  OnChanges,
} from '@angular/core';
import { OpeningHours } from '@domain/models';
import { groupOpeningHours, Shift } from '@domain/utils/opening-hours';
import { TimeOfDayPipe } from '@shared/pipes/time-of-day.pipe';
import { formatDays } from '@shared/utils/format-days';

interface HoursRow {
  readonly days: string;
  readonly shifts: readonly Shift[];
}

/** The week's opening hours, with days that share the same hours on one row. */
@Component({
  selector: 'app-opening-hours',
  standalone: true,
  imports: [NgFor, NgIf, TimeOfDayPipe],
  templateUrl: './opening-hours.component.html',
  styleUrls: ['./opening-hours.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OpeningHoursComponent implements OnChanges {
  @Input() hours: readonly OpeningHours[] = [];

  rows: readonly HoursRow[] = [];

  private readonly dayNames = getLocaleDayNames(
    inject(LOCALE_ID),
    FormStyle.Format,
    TranslationWidth.Abbreviated,
  );

  ngOnChanges(): void {
    this.rows = groupOpeningHours(this.hours).map((group) => ({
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
