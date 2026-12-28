/** What a backup holds: `strip.json`, and the photos as `photos/2027-08-14.jpg`. */

import { dayKey, parseKey } from '../dates.ts';
import { decodeStripe, encodeStripe, type Day } from '../storage/day.ts';

export const LIST = 'strip.json';
export const photoPath = (day: string) => `photos/${day}.jpg`;

/** Raise this only when older versions of the app could no longer read the file. */
const VERSION = 1;

export type SavedDay = Omit<Day, 'photo'>;

export const backupName = (now: Date) => `Sky Strip ${dayKey(now)}.zip`;

export class NewerBackupError extends Error {}

export function writeList(days: Day[]): string {
  const saved = days.map(({ day, takenAt, utcOffset, stripe }) => ({
    day,
    takenAt,
    utcOffset,
    colors: encodeStripe(stripe),
  }));
  return JSON.stringify({ app: 'Sky Strip', version: VERSION, days: saved }, null, 1);
}

function isDay(day: unknown): day is string {
  if (typeof day !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(day)) return false;
  const { year, month, date } = parseKey(day);
  const real = new Date(Date.UTC(year, month, date));
  return real.getUTCMonth() === month && real.getUTCDate() === date;
}

/** Checks everything first, so a damaged file never gets halfway into the strip. */
export function readList(text: string): SavedDay[] {
  const list = JSON.parse(text);
  if (list?.app !== 'Sky Strip' || !Array.isArray(list.days)) throw new Error('Not a Sky Strip backup');
  if (list.version > VERSION) throw new NewerBackupError();

  const days = list.days.map(({ day, takenAt, utcOffset, colors }: Record<string, unknown>): SavedDay => {
    if (
      !isDay(day) ||
      !Number.isFinite(takenAt) ||
      !Number.isFinite(utcOffset) ||
      typeof colors !== 'string' ||
      !/^[0-9a-f]{144}$/.test(colors)
    )
      throw new Error(`Damaged day ${String(day)}`);
    return { day, takenAt: takenAt as number, utcOffset: utcOffset as number, stripe: decodeStripe(colors) };
  });
  return days.sort((a: SavedDay, b: SavedDay) => (a.day < b.day ? -1 : 1));
}
