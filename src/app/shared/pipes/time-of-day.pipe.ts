import { formatDate } from '@angular/common';
import { inject, LOCALE_ID, Pipe, PipeTransform } from '@angular/core';

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** Formats a 24-hour `HH:mm` string for the app locale, e.g. `22:00` → `10:00 PM` (en-US). */
@Pipe({ name: 'timeOfDay', standalone: true })
export class TimeOfDayPipe implements PipeTransform {
  private readonly locale = inject(LOCALE_ID);

  transform(value: string | null | undefined): string {
    const match = value ? TIME_PATTERN.exec(value) : null;
    if (!match) {
      return '';
    }
    const date = new Date(2000, 0, 1, Number(match[1]), Number(match[2]));
    return formatDate(date, 'shortTime', this.locale);
  }
}
