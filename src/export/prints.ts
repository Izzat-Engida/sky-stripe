/** The three prints, and where the strip goes on each. */

import { crc32 } from '../backup/zip.ts';

export type PrintKind = 'poster' | 'wallpaper' | 'square';

type Size = { width: number; height: number };

export type Print = Size & {
  strip: Size & { x: number; y: number };
  /** Dots per inch, so print programs open it at the right size. */
  dpi?: number;
  /** Where the year is written, for prints with a margin. */
  year?: { size: number; x: number; y: number };
};

/**
 * A3 at 300 dots per inch. The strip is 2,920 dots wide, exactly 8 for each
 * day of the year. The deeper bottom margin is how framed pictures are matted.
 */
const POSTER: Print = {
  width: 3508,
  height: 4961,
  strip: { x: 294, y: 294, width: 2920, height: 4047 },
  dpi: 300,
  year: { size: 150, x: 294, y: 4661 },
};

const filled = (size: Size): Print => ({ ...size, strip: { x: 0, y: 0, ...size } });

/** `screen` is this phone's screen in real pixels. */
export const printOf = (kind: PrintKind, screen: Size): Print =>
  kind === 'poster' ? POSTER : filled(kind === 'square' ? { width: 1080, height: 1080 } : screen);

/** The size of a PNG's header, which every PNG starts with. */
const HEADER = 33;

/** Writes the print size into a PNG. Without it, print programs guess, usually far too big. */
export function withDpi(png: Uint8Array, dpi: number): Uint8Array {
  const perMeter = Math.round(dpi / 0.0254);
  const chunk = new Uint8Array(21);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, 9);
  chunk.set([0x70, 0x48, 0x59, 0x73], 4); // "pHYs"
  view.setUint32(8, perMeter);
  view.setUint32(12, perMeter);
  chunk[16] = 1; // per meter
  view.setUint32(17, crc32(chunk.subarray(4, 17)));

  const out = new Uint8Array(png.length + chunk.length);
  out.set(png.subarray(0, HEADER));
  out.set(chunk, HEADER);
  out.set(png.subarray(HEADER), HEADER + chunk.length);
  return out;
}
