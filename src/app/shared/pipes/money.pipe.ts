import { DEFAULT_CURRENCY_CODE, inject, LOCALE_ID, Pipe, PipeTransform } from '@angular/core';

/**
 * Formats an integer amount in minor units (cents, paisa …) as localised currency.
 * Locale and currency come from Angular's LOCALE_ID / DEFAULT_CURRENCY_CODE (configured from APP_CONFIG).
 *
 * @example {{ 1299 | money }} → "$12.99"
 */
@Pipe({ name: 'money', standalone: true })
export class MoneyPipe implements PipeTransform {
  private readonly formatter = new Intl.NumberFormat(inject(LOCALE_ID), {
    style: 'currency',
    currency: inject(DEFAULT_CURRENCY_CODE),
  });
  private readonly minorUnitsPerMajor =
    10 ** (this.formatter.resolvedOptions().maximumFractionDigits ?? 2);

  transform(amountMinor: number | null | undefined): string {
    if (amountMinor === null || amountMinor === undefined || !Number.isFinite(amountMinor)) {
      return '';
    }
    return this.formatter.format(amountMinor / this.minorUnitsPerMajor);
  }
}
