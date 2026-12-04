import { TestBed } from '@angular/core/testing';

import { TimeOfDayPipe } from './time-of-day.pipe';

describe('TimeOfDayPipe', () => {
  let pipe: TimeOfDayPipe;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [TimeOfDayPipe] });
    pipe = TestBed.inject(TimeOfDayPipe);
  });

  it('should format 24-hour times for the locale', () => {
    expect(pipe.transform('22:00')).toBe('10:00 PM');
    expect(pipe.transform('09:05')).toBe('9:05 AM');
    expect(pipe.transform('00:00')).toBe('12:00 AM');
  });

  it('should return an empty string for missing or malformed values', () => {
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform(undefined)).toBe('');
    expect(pipe.transform('25:00')).toBe('');
    expect(pipe.transform('9:00')).toBe('');
  });
});
