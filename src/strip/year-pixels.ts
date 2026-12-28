import type { RGB } from '../color/stripe.ts';
import { daysBefore, daysInYear, parseKey } from '../dates.ts';

/**
 * Draws a year as RGBA pixels: one column per day, colors blended top to bottom.
 * Days without a photo stay transparent, which leaves the gap.
 */
export function yearPixels(days: { day: string; stripe: RGB[] }[], year: number, height: number) {
  const width = daysInYear(year);
  const pixels = new Uint8Array(width * height * 4);

  for (const { day, stripe } of days) {
    const { month, date } = parseKey(day);
    const x = daysBefore(year, month, date);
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
  return { pixels, width, height };
}

/** The month at a point along the strip, from 0 (January 1) to 1 (December 31). */
export function monthAt(year: number, share: number): number {
  const day = Math.min(daysInYear(year) - 1, Math.max(0, Math.floor(share * daysInYear(year))));
  let month = 11;
  while (daysBefore(year, month) > day) month--;
  return month;
}
