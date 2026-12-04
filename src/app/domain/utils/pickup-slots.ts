import { OpeningHours } from '../models';

const MINUTES_PER_DAY = 24 * 60;
const MS_PER_MINUTE = 60_000;

export interface PickupSlotOptions {
  /** Minutes the kitchen needs; no slot is earlier than now (or opening) plus this. */
  readonly leadMinutes: number;
  /** Spacing of the offered times. Default 15. */
  readonly intervalMinutes?: number;
  /** How many calendar days to offer, starting today. Default 2 (today and tomorrow). */
  readonly days?: number;
}

function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

/**
 * Pickup times customers can choose, in device local time: every `intervalMinutes` within an
 * opening period, at least `leadMinutes` after both `now` and the opening time, and before closing.
 * Periods that run past midnight (e.g. 18:00–01:00) are supported. Sorted, without duplicates.
 */
export function getPickupSlots(
  hours: readonly OpeningHours[],
  now: Date,
  options: PickupSlotOptions,
): Date[] {
  const interval = options.intervalMinutes ?? 15;
  const days = options.days ?? 2;
  const lead = options.leadMinutes * MS_PER_MINUTE;
  const lastDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
  const slots = new Set<number>();

  // Start a day early: yesterday's late period may still be open after midnight.
  for (let offset = -1; offset < days; offset++) {
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    for (const period of hours.filter((h) => h.day === midnight.getDay())) {
      const opensMinute = toMinutes(period.opens);
      let closesMinute = toMinutes(period.closes);
      if (closesMinute <= opensMinute) {
        closesMinute += MINUTES_PER_DAY;
      }
      const opens = atMinute(midnight, opensMinute);
      const closes = atMinute(midnight, closesMinute);
      const earliest = Math.max(now.getTime(), opens.getTime()) + lead;

      for (
        let slot = roundUp(earliest, midnight, interval);
        slot < closes.getTime() && slot < lastDay.getTime();
        slot = atMinute(new Date(slot), interval).getTime()
      ) {
        slots.add(slot);
      }
    }
  }
  return [...slots].sort((a, b) => a - b).map((time) => new Date(time));
}

/** `date` plus `minutes`, in local time (so it stays correct across daylight-saving changes). */
function atMinute(date: Date, minutes: number): Date {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    date.getHours(),
    date.getMinutes() + minutes,
  );
}

/** The first whole `interval` (counted from local midnight) at or after `time`. */
function roundUp(time: number, midnight: Date, interval: number): number {
  const minutesSinceMidnight = Math.ceil((time - midnight.getTime()) / MS_PER_MINUTE);
  return atMinute(midnight, Math.ceil(minutesSinceMidnight / interval) * interval).getTime();
}
