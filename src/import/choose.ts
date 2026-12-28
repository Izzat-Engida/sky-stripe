/** Decides which day each gallery photo belongs to, and which to add. */

import { dayKey, keyOf } from '../dates.ts';
import type { Moment } from '../storage/day.ts';

export type Pick = Moment & {
  uri: string;
  /** Whether the strip already has a photo that day. */
  filled: boolean;
};

/**
 * Reads when a photo was taken from its EXIF data. Null when it doesn't say,
 * which is normal for screenshots and photos sent through chat apps.
 */
export function takenAt(exif: Record<string, unknown> | null | undefined, now: Date): Moment | null {
  // The plain DateTime tag is left out: it changes when a photo is edited.
  const text = [exif?.DateTimeOriginal, exif?.DateTimeDigitized].find((tag) => typeof tag === 'string' && tag);
  const parts = /^(\d{4})[:-](\d\d)[:-](\d\d)[ T](\d\d):(\d\d):(\d\d)/.exec(String(text ?? ''));
  if (!parts) return null;

  const [year, month, date, hour, minute, second] = parts.slice(1).map(Number);
  const local = Date.UTC(year, month - 1, date, hour, minute, second);
  const day = keyOf(year, month - 1, date);
  // A date that doesn't exist, or hasn't come yet, means the camera's clock was wrong.
  if (year < 1900 || new Date(local).toISOString().slice(0, 10) !== day || day > dayKey(now)) return null;

  const offset = /^([+-])(\d\d):(\d\d)/.exec(String(exif?.OffsetTimeOriginal ?? ''));
  const utcOffset = offset
    ? (offset[1] === '-' ? -1 : 1) * (Number(offset[2]) * 60 + Number(offset[3]))
    : -new Date(year, month - 1, date, hour, minute, second).getTimezoneOffset();
  return { day, takenAt: local - utcOffset * 60_000, utcOffset };
}

/** Starts with the earliest photo of each day the strip is missing. Expects picks oldest first. */
export function firstChoice(picks: Pick[]): string[] {
  const byDay = new Map<string, string>();
  for (const { day, uri, filled } of picks) if (!filled && !byDay.has(day)) byDay.set(day, uri);
  return [...byDay.values()];
}

/** Adds or removes a photo. A day holds one, so adding takes out any other from that day. */
export function toggle(picks: Pick[], chosen: string[], uri: string): string[] {
  if (chosen.includes(uri)) return chosen.filter((other) => other !== uri);
  const day = picks.find((pick) => pick.uri === uri)?.day;
  const sameDay = new Set(picks.filter((pick) => pick.day === day).map((pick) => pick.uri));
  return [...chosen.filter((other) => !sameDay.has(other)), uri];
}
