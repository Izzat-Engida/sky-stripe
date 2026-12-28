/** Works out when reminders should come. No phone features here, so it can be tested. */

export type Reminder = {
  on: boolean;
  /** Time of day, in minutes after midnight. */
  minutes: number;
};

export const DEFAULT_REMINDER: Reminder = { on: false, minutes: 18 * 60 };

/**
 * How many reminders wait on the phone at once. Opening the app tops them up,
 * so they only run out after two months away. iPhones allow 64.
 */
export const AHEAD = 60;

const PREFIX = 'reminder-';

export const timeText = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

/** The coming reminders, one a day. Today is skipped if it has passed or already has a photo. */
export function reminderTimes(now: Date, minutes: number, photographedToday: boolean): Date[] {
  const at = (days: number) =>
    // Built from the calendar date, so it keeps the same clock time when the clocks change.
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, 0, minutes);
  const first = photographedToday || at(0) <= now ? 1 : 0;
  return Array.from({ length: AHEAD }, (_, i) => at(first + i));
}

/** What to change so that exactly the wanted reminders are waiting. */
export function changes(wanted: Date[], waiting: string[]): { add: { id: string; date: Date }[]; cancel: string[] } {
  const ids = new Map(wanted.map((date) => [`${PREFIX}${date.getTime()}`, date]));
  return {
    add: [...ids].filter(([id]) => !waiting.includes(id)).map(([id, date]) => ({ id, date })),
    cancel: waiting.filter((id) => !ids.has(id)),
  };
}
