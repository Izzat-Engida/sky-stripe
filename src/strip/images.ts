import { AlphaType, ColorType, Skia, type SkImage } from '@shopify/react-native-skia';

import type { RGB } from '@/color/stripe';

import { spanPixels, stripePixels, yearPixels, type Pixels, type StripeDay } from './year-pixels';

/** Pixel rows per day. Enough for a smooth blend at any screen size. */
const ROWS = 192;

const toImage = ({ pixels, width, height }: Pixels): SkImage | null =>
  Skia.Image.MakeImage(
    { width, height, colorType: ColorType.RGBA_8888, alphaType: AlphaType.Unpremul },
    Skia.Data.fromBytes(pixels),
    width * 4,
  );

/** A year, one pixel wide per day. */
export const yearImage = (days: StripeDay[], year: number) =>
  toImage(yearPixels(days, year, ROWS));

/** From the year's first photo to its last, one pixel wide per day. */
export const spanImage = (days: StripeDay[], rows: number) => toImage(spanPixels(days, rows));

/** One day, one pixel wide. */
export const stripeImage = (stripe: RGB[]) => toImage(stripePixels(stripe, ROWS));
