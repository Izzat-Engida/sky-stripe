export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** A month on the calendar. January is 0. */
export type Month = { year: number; month: number };

const DAY_MS = 86_400_000;
const two = (n: number) => String(n).padStart(2, '0');

/** A calendar date as text, like 2027-08-14. */
export const keyOf = (year: number, month: number, date: number) => `${year}-${two(month + 1)}-${two(date)}`;

/** The date on the phone's own calendar, not the UTC date. */
export const dayKey = (date: Date) => keyOf(date.getFullYear(), date.getMonth(), date.getDate());

export function parseKey(key: string): Month & { date: number } {
  const [year, month, date] = key.split('-').map(Number);
  return { year, month: month - 1, date };
}

/** Like 14 Aug 2027. */
export function dateText(key: string): string {
  const { year, month, date } = parseKey(key);
  return `${date} ${MONTHS[month].slice(0, 3)} ${year}`;
}

export function weekday(key: string): string {
  const { year, month, date } = parseKey(key);
  return WEEKDAYS[new Date(Date.UTC(year, month, date)).getUTCDay()];
}

export const daysInMonth = ({ year, month }: Month) => new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

/** How many days of the year come before this date. January 1 gives 0. */
export const daysBefore = (year: number, month: number, date = 1) =>
  (Date.UTC(year, month, date) - Date.UTC(year, 0, 1)) / DAY_MS;

export const daysInYear = (year: number) => (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / DAY_MS;

export const addMonths = ({ year, month }: Month, count: number): Month => {
  const total = year * 12 + month + count;
  return { year: Math.floor(total / 12), month: total % 12 };
};

/** Negative when a comes before b, 0 when they are the same month. */
export const compareMonths = (a: Month, b: Month) => (a.year - b.year) * 12 + a.month - b.month;
