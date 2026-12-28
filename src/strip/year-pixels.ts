import type { RGB } from '../color/stripe.ts';
import { daysBefore, daysInYear, parseKey } from '../dates.ts';

export type StripeDay = { day: string; stripe: RGB[] };

export type Pixels = { pixels: Uint8Array; width: number; height: number };

/** Draws a stripe into one column, blending its colors top to bottom. */
function drawColumn({ pixels, width, height }: Pixels, x: number, stripe: RGB[]) {
  const last = stripe.length - 1;
  for (let y = 0; y < height; y++) {
    const place = Math.min(last, Math.max(0, ((y + 0.5) / height) * stripe.length - 0.5));
    const above = stripe[Math.floor(place)];
    const below = stripe[Math.ceil(place)];
    const mix = place - Math.floor(place);
    const at = (y * width + x) * 4;
    for (let c = 0; c < 3; c++) pixels[at + c] = Math.round(above[c] + (below[c] - above[c]) * mix);
    pixels[at + 3] = 255;
  }
}

/** One stripe as RGBA pixels, a single pixel wide. */
export function stripePixels(stripe: RGB[], height: number): Pixels {
  const drawing = { pixels: new Uint8Array(height * 4), width: 1, height };
  drawColumn(drawing, 0, stripe);
  return drawing;
}

/**
 * Draws a year as RGBA pixels, one column per day.
 * Days without a photo stay transparent, which leaves the gap.
 */
export const yearPixels = (days: StripeDay[], year: number, height: number): Pixels =>
  drawDays(days, 0, daysInYear(year), height);

/** The same, but only from the first photo to the last. Expects days of one year, oldest first. */
export function spanPixels(days: StripeDay[], height: number): Pixels {
  const first = columnOf(days[0].day);
  return drawDays(days, first, columnOf(days[days.length - 1].day) - first + 1, height);
}

function columnOf(day: string): number {
  const { year, month, date } = parseKey(day);
  return daysBefore(year, month, date);
}

function drawDays(days: StripeDay[], start: number, width: number, height: number): Pixels {
  const drawing = { pixels: new Uint8Array(width * height * 4), width, height };
  for (const { day, stripe } of days) drawColumn(drawing, columnOf(day) - start, stripe);
  return drawing;
}

/** The month at a point along the strip, from 0 (January 1) to 1 (December 31). */
export function monthAt(year: number, share: number): number {
  const day = Math.min(daysInYear(year) - 1, Math.max(0, Math.floor(share * daysInYear(year))));
  let month = 11;
  while (daysBefore(year, month) > day) month--;
  return month;
}
