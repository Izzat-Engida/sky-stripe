import type { RGB } from '../color/stripe.ts';
import { dayKey } from '../dates.ts';

/** When a photo was taken. */
export type Moment = {
  /** Calendar date where the photo was taken, like 2027-08-14. */
  day: string;
  takenAt: number; // milliseconds since 1970
  /** Minutes ahead of UTC when it was taken, so the time stays right after travel. */
  utcOffset: number;
};

/** One photographed day. Days without a photo have no record. */
export type Day = Moment & {
  /** 24 colors, top to bottom, without any boost. */
  stripe: RGB[];
  /** File name only. The app's folder can move when it updates. */
  photo: string;
};

/** A moment on the phone's own clock. */
export const momentOf = (date: Date): Moment => ({
  day: dayKey(date),
  takenAt: date.getTime(),
  utcOffset: -date.getTimezoneOffset(),
});

const two = (n: number) => String(n).padStart(2, '0');

/** Time on the clock where the photo was taken, like 18:42. */
export function clockTime({ takenAt, utcOffset }: Pick<Day, 'takenAt' | 'utcOffset'>): string {
  const local = new Date(takenAt + utcOffset * 60_000);
  return `${two(local.getUTCHours())}:${two(local.getUTCMinutes())}`;
}

/** 24 colors as 144 hex characters. */
export function encodeStripe(stripe: RGB[]): string {
  return stripe
    .flat()
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('');
}

export function decodeStripe(hex: string): RGB[] {
  const stripe: RGB[] = [];
  for (let i = 0; i < hex.length; i += 6) {
    const n = parseInt(hex.slice(i, i + 6), 16);
    stripe.push([n >> 16, (n >> 8) & 255, n & 255]);
  }
  return stripe;
}
