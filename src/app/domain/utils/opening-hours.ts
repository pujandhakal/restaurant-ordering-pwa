import { OpeningHours } from '../models';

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
