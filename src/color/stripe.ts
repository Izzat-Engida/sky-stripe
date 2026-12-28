/**
 * Turns the pixels inside the guide box into a stripe: 24 colors, top to bottom.
 *
 * Plain TypeScript with no dependencies, so the color test script and the app
 * run exactly the same code. Stripes are stored unboosted; boosting happens
 * only when drawing, so its strength can change without re-reading photos.
 */

export const STRIPE_COLORS = 24;

/** Share of each band's darkest and lightest pixels to ignore (wires, birds, sun glare). */
const TRIM = 0.2;

/** Lightness that boosting leaves unchanged. */
const BOOST_PIVOT = 0.7;

export type RGB = [number, number, number]; // 0-255 sRGB
export type Lab = [number, number, number]; // OKLab: lightness, green-red, blue-yellow

const toLinear = (v: number) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

const fromLinear = (c: number) => {
  const v = c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;
  return Math.round(Math.min(1, Math.max(0, v)) * 255);
};

export function rgbToLab([r8, g8, b8]: RGB): Lab {
  const r = toLinear(r8);
  const g = toLinear(g8);
  const b = toLinear(b8);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function labToLinear([L, a, b]: Lab): [number, number, number] {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

/** Colors too vivid for the screen lose saturation, not hue. */
export function labToRgb([L, a, b]: Lab): RGB {
  const lightness = Math.min(1, Math.max(0, L));
  const fits = (k: number) =>
    labToLinear([lightness, a * k, b * k]).every((c) => c >= -0.0005 && c <= 1.0005);

  let keep = 1;
  if (!fits(1)) {
    let low = 0;
    let high = 1;
    for (let i = 0; i < 12; i++) {
      const mid = (low + high) / 2;
      if (fits(mid)) low = mid;
      else high = mid;
    }
    keep = low;
  }
  const [r, g, bl] = labToLinear([lightness, a * keep, b * keep]);
  return [fromLinear(r), fromLinear(g), fromLinear(bl)];
}

/** `pixels` is RGBA, already cropped to the guide box. */
export function extractStripe(pixels: Uint8Array, width: number, height: number): RGB[] {
  if (width < 1 || height < STRIPE_COLORS) {
    throw new Error(`Need at least 1x${STRIPE_COLORS} pixels, got ${width}x${height}`);
  }
  if (pixels.length !== width * height * 4) {
    throw new Error(`Expected ${width * height * 4} RGBA bytes, got ${pixels.length}`);
  }

  const stripe: RGB[] = [];
  for (let band = 0; band < STRIPE_COLORS; band++) {
    const top = Math.floor((band * height) / STRIPE_COLORS);
    const bottom = Math.floor(((band + 1) * height) / STRIPE_COLORS);

    const labs: Lab[] = [];
    for (let i = top * width * 4; i < bottom * width * 4; i += 4) {
      labs.push(rgbToLab([pixels[i], pixels[i + 1], pixels[i + 2]]));
    }
    labs.sort((p, q) => p[0] - q[0]);

    const cut = Math.floor(labs.length * TRIM);
    const kept = labs.slice(cut, labs.length - cut);
    const sum: Lab = [0, 0, 0];
    for (const lab of kept) {
      sum[0] += lab[0];
      sum[1] += lab[1];
      sum[2] += lab[2];
    }
    stripe.push(labToRgb([sum[0] / kept.length, sum[1] / kept.length, sum[2] / kept.length]));
  }
  return stripe;
}

/**
 * Spreads colors apart: 1 changes nothing, 1.3 is 30% more different.
 * Depends only on the stripe itself, so adding a new day never recolors old ones,
 * and gray skies stay gray.
 */
export function boostStripe(stripe: RGB[], amount: number): RGB[] {
  if (amount === 1) return stripe;
  return stripe.map((rgb) => {
    const [L, a, b] = rgbToLab(rgb);
    return labToRgb([BOOST_PIVOT + (L - BOOST_PIVOT) * amount, a * amount, b * amount]);
  });
}

/** How different two stripes look, 0-100. Around 2 is barely visible side by side. */
export function stripeDistance(a: RGB[], b: RGB[]): number {
  let total = 0;
  for (let i = 0; i < a.length; i++) {
    const p = rgbToLab(a[i]);
    const q = rgbToLab(b[i]);
    total += Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  }
  return (total / a.length) * 100;
}
