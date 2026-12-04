import { DayOfWeek, OpeningHours } from '../models';

export interface OpenStatus {
  readonly isOpen: boolean;
  /** `HH:mm` closing time when open, otherwise `null`. */
  readonly closesAt: string | null;
  /** `HH:mm` of the next opening when closed (today or a following day), otherwise `null`. */
  readonly opensAt: string | null;
}

const MINUTES_PER_DAY = 24 * 60;

function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

/**
 * Works out whether the restaurant is open at `now` (device local time).
 * Supports hours that run past midnight (e.g. opens 18:00, closes 01:00).
 */
export function getOpenStatus(hours: readonly OpeningHours[], now: Date): OpenStatus {
  const day = now.getDay();
  const minute = now.getHours() * 60 + now.getMinutes();
  const yesterday = (day + 6) % 7;

  for (const slot of hours) {
    const opens = toMinutes(slot.opens);
    let closes = toMinutes(slot.closes);
    if (closes <= opens) {
      closes += MINUTES_PER_DAY;
    }
    const openToday = slot.day === day && minute >= opens && minute < closes;
    const spillFromYesterday = slot.day === yesterday && minute + MINUTES_PER_DAY < closes;
    if (openToday || spillFromYesterday) {
      return { isOpen: true, closesAt: slot.closes, opensAt: null };
    }
  }

  return { isOpen: false, closesAt: null, opensAt: findNextOpening(hours, day, minute) };
}

function findNextOpening(
  hours: readonly OpeningHours[],
  day: number,
  minute: number,
): string | null {
  for (let offset = 0; offset < 7; offset++) {
    const candidate = (day + offset) % 7;
    const slots = hours
      .filter((slot) => slot.day === candidate && (offset > 0 || toMinutes(slot.opens) > minute))
      .sort((a, b) => toMinutes(a.opens) - toMinutes(b.opens));
    if (slots.length > 0) {
      return slots[0].opens;
    }
  }
  return null;
}

/** One opening period within a day. */
export interface Shift {
  readonly opens: string;
  readonly closes: string;
}

/** Days that share exactly the same shifts (an empty `shifts` list means closed). */
export interface OpeningHoursGroup {
  /** In display order, Monday first. */
  readonly days: readonly DayOfWeek[];
  readonly shifts: readonly Shift[];
}

/** Monday-first week, the convention used for printed opening hours. */
export const DISPLAY_WEEK: readonly DayOfWeek[] = [1, 2, 3, 4, 5, 6, 0];

/**
 * Groups the week's days by identical opening hours, for display ("Mon – Fri 11:00 – 22:00").
 * Days without hours are grouped as closed. Groups keep the order of their first day.
 */
export function groupOpeningHours(hours: readonly OpeningHours[]): OpeningHoursGroup[] {
  const groups = new Map<string, { days: DayOfWeek[]; shifts: Shift[] }>();
  for (const day of DISPLAY_WEEK) {
    const shifts = hours
      .filter((slot) => slot.day === day)
      .map(({ opens, closes }) => ({ opens, closes }))
      .sort((a, b) => toMinutes(a.opens) - toMinutes(b.opens));
    const key = shifts.map((s) => `${s.opens}-${s.closes}`).join(',');
    const group = groups.get(key);
    if (group) {
      group.days.push(day);
    } else {
      groups.set(key, { days: [day], shifts });
    }
  }
  return [...groups.values()];
}
