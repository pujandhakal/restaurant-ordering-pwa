import { DEFAULT_CURRENCY_CODE, LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { MoneyPipe } from './money.pipe';

describe('MoneyPipe', () => {
  function setup(locale: string, currency: string): MoneyPipe {
    TestBed.configureTestingModule({
      providers: [
        MoneyPipe,
        { provide: LOCALE_ID, useValue: locale },
        { provide: DEFAULT_CURRENCY_CODE, useValue: currency },
      ],
    });
    return TestBed.inject(MoneyPipe);
  }

  it('should format minor units as currency', () => {
    const pipe = setup('en-US', 'USD');

    expect(pipe.transform(1299)).toBe('$12.99');
    expect(pipe.transform(0)).toBe('$0.00');
    expect(pipe.transform(123456)).toBe('$1,234.56');
  });

  it('should respect currencies without minor units', () => {
    const pipe = setup('en-US', 'JPY');

    expect(pipe.transform(500)).toBe('¥500');
  });

  it('should return an empty string for missing or invalid amounts', () => {
    const pipe = setup('en-US', 'USD');

    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform(undefined)).toBe('');
    expect(pipe.transform(Number.NaN)).toBe('');
  });
});
