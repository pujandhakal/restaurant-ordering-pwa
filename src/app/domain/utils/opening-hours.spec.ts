import { OpeningHours } from '../models';
import { getOpenStatus } from './opening-hours';

// 2026-12-07 is a Monday (day 1).
const at = (day: number, time: string): Date => {
  const [h, m] = time.split(':').map(Number);
  return new Date(2026, 11, 6 + day, h, m);
};

describe('getOpenStatus', () => {
  const weekdays: OpeningHours[] = [1, 2, 3, 4, 5].map((day) => ({
    day: day as OpeningHours['day'],
    opens: '11:00',
    closes: '22:00',
  }));

  it('should be open inside opening hours', () => {
    expect(getOpenStatus(weekdays, at(1, '12:30'))).toEqual({
      isOpen: true,
      closesAt: '22:00',
      opensAt: null,
    });
  });

  it('should report the opening time later the same day', () => {
    expect(getOpenStatus(weekdays, at(1, '09:00'))).toEqual({
      isOpen: false,
      closesAt: null,
      opensAt: '11:00',
    });
  });

  it('should be closed exactly at closing time and point to the next day', () => {
    expect(getOpenStatus(weekdays, at(1, '22:00'))).toEqual({
      isOpen: false,
      closesAt: null,
      opensAt: '11:00',
    });
  });

  it('should skip closed days when finding the next opening', () => {
    const status = getOpenStatus(weekdays, at(6, '12:00')); // Saturday

    expect(status.isOpen).toBeFalse();
    expect(status.opensAt).toBe('11:00');
  });

  it('should handle hours that run past midnight', () => {
    const lateNight: OpeningHours[] = [{ day: 5, opens: '18:00', closes: '02:00' }]; // Friday

    expect(getOpenStatus(lateNight, at(5, '23:30')).isOpen).toBeTrue();
    expect(getOpenStatus(lateNight, at(6, '01:30')).isOpen).toBeTrue(); // early Saturday
    expect(getOpenStatus(lateNight, at(6, '02:30')).isOpen).toBeFalse();
  });

  it('should support split shifts on the same day', () => {
    const splitShift: OpeningHours[] = [
      { day: 1, opens: '17:00', closes: '22:00' },
      { day: 1, opens: '11:00', closes: '14:00' },
    ];

    expect(getOpenStatus(splitShift, at(1, '15:00'))).toEqual({
      isOpen: false,
      closesAt: null,
      opensAt: '17:00',
    });
    expect(getOpenStatus(splitShift, at(1, '08:00')).opensAt).toBe('11:00');
    expect(getOpenStatus(splitShift, at(1, '12:00')).closesAt).toBe('14:00');
  });

  it('should return no next opening when there are no hours at all', () => {
    expect(getOpenStatus([], at(1, '12:00'))).toEqual({
      isOpen: false,
      closesAt: null,
      opensAt: null,
    });
  });
});
