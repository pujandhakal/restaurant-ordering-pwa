import { OpeningHours } from '../models';
import { getPickupSlots } from './pickup-slots';

/** Local-time "HH:mm" of each slot. */
const times = (slots: Date[]): string[] =>
  slots.map(
    (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`,
  );

// Monday 7 December 2026, local time.
const monday = (hours: number, minutes = 0): Date => new Date(2026, 11, 7, hours, minutes);
const LUNCH_MONDAY: OpeningHours[] = [{ day: 1, opens: '11:00', closes: '12:00' }];

describe('getPickupSlots', () => {
  it('should offer times every interval from now plus the lead time until closing', () => {
    const slots = getPickupSlots(LUNCH_MONDAY, monday(11, 7), { leadMinutes: 20 });

    expect(times(slots)).toEqual(['11:30', '11:45']);
  });

  it('should start after opening plus the lead time when ordering before opening', () => {
    const slots = getPickupSlots(LUNCH_MONDAY, monday(8), { leadMinutes: 20, intervalMinutes: 10 });

    expect(times(slots)).toEqual(['11:20', '11:30', '11:40', '11:50']);
  });

  it('should offer nothing once the kitchen cannot finish before closing', () => {
    expect(getPickupSlots(LUNCH_MONDAY, monday(11, 45), { leadMinutes: 20 })).toEqual([]);
  });

  it('should include tomorrow but not later days', () => {
    const hours: OpeningHours[] = [
      { day: 1, opens: '11:00', closes: '11:30' },
      { day: 2, opens: '11:00', closes: '11:30' },
      { day: 3, opens: '11:00', closes: '11:30' },
    ];

    const slots = getPickupSlots(hours, monday(12), { leadMinutes: 15 });

    expect(slots.map((d) => d.getDay())).toEqual([2]);
    expect(times(slots)).toEqual(['11:15']);
    expect(getPickupSlots(hours, monday(12), { leadMinutes: 15, days: 3 }).length).toBe(2);
  });

  it('should handle periods past midnight, including yesterday’s', () => {
    const lateSunday: OpeningHours[] = [{ day: 0, opens: '22:00', closes: '01:00' }];

    // 00:10 on Monday: Sunday's period is still open until 01:00.
    const slots = getPickupSlots(lateSunday, monday(0, 10), { leadMinutes: 15, days: 1 });

    expect(times(slots)).toEqual(['00:30', '00:45']);
  });

  it('should merge split shifts in order without duplicates', () => {
    const split: OpeningHours[] = [
      { day: 1, opens: '17:00', closes: '17:30' },
      { day: 1, opens: '11:00', closes: '11:30' },
      { day: 1, opens: '11:00', closes: '11:30' },
    ];

    const slots = getPickupSlots(split, monday(9), { leadMinutes: 0, days: 1 });

    expect(times(slots)).toEqual(['11:00', '11:15', '17:00', '17:15']);
  });
});
