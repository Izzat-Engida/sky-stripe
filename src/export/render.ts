import {
  FilterMode,
  ImageFormat,
  MipmapMode,
  PaintStyle,
  Skia,
  type SkImage,
  type SkTypeface,
} from '@shopify/react-native-skia';
import { Directory, File, Paths } from 'expo-file-system';

import { spanImage } from '@/strip/images';
import type { StripeDay } from '@/strip/year-pixels';
import { colors } from '@/theme';

import { printOf, withDpi, type PrintKind } from './prints';

const folder = new Directory(Paths.cache, 'prints');

/** More rows than this can't be told apart, even on the poster. */
const MAX_ROWS = 1024;

/** Draws a print at full size and saves it as a temporary PNG. Expects at least one day. */
export async function renderPrint(
  kind: PrintKind,
  days: StripeDay[],
  screen: { width: number; height: number },
  typeface: SkTypeface | null,
): Promise<File> {
  const print = printOf(kind, screen);
  const { strip } = print;
  const image = spanImage(days, Math.min(MAX_ROWS, strip.height));
  // Drawn in memory: a poster is larger than some phones' graphics chips allow.
  const surface = Skia.Surface.Make(print.width, print.height);
  if (!image || !surface) throw new Error('Could not draw the print');

  let picture: SkImage | null = null;
  try {
    const canvas = surface.getCanvas();
    // Paper white on the poster, so a printer doesn't tint the margins.
    canvas.clear(Skia.Color(kind === 'poster' ? colors.white : colors.paper));
    canvas.drawImageRectOptions(
      image,
      Skia.XYWHRect(0, 0, image.width(), image.height()),
      Skia.XYWHRect(strip.x, strip.y, strip.width, strip.height),
      FilterMode.Nearest,
      MipmapMode.None,
    );
    if (print.year && typeface) {
      const paint = Skia.Paint();
      paint.setStyle(PaintStyle.Fill);
      paint.setAntiAlias(true);
      paint.setColor(Skia.Color(colors.ink));
      canvas.drawText(days[0].day.slice(0, 4), print.year.x, print.year.y, paint, Skia.Font(typeface, print.year.size));
    }
    surface.flush();
    picture = surface.makeImageSnapshot();
    const png = picture.encodeToBytes(ImageFormat.PNG, 100);

    // Clears the last print too. It's kept until now because a shared file may still be in use.
    if (folder.exists) folder.delete();
    folder.create({ intermediates: true, idempotent: true });
    const file = new File(folder, `Sky Strip ${days[0].day.slice(0, 4)} ${kind}.png`);
    await file.write(print.dpi ? withDpi(png, print.dpi) : png);
    return file;
  } finally {
    picture?.dispose();
    image.dispose();
    surface.dispose();
  }
}
