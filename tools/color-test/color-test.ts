/**
 * Color test: do different skies give stripes that look different?
 * Reads every photo in a folder and writes out/report.png.
 *
 *   npm start -- [folder] [--box left,top,width,height]
 *
 * The box is in percent of the photo and stands in for the app's guide box.
 */
import { mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
import { boostStripe, extractStripe, stripeDistance, type RGB } from '../../src/color/stripe.ts';

const BOOSTS = [1, 1.25, 1.5];
const LOOKALIKE = 4; // below this, two days are hard to tell apart in the strip

const here = import.meta.dirname;
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { box: { type: 'string', default: '20,5,60,50' } },
});
const folder = path.resolve(positionals[0] ?? path.join(here, 'photos'));
const box = values.box.split(',').map(Number);
const [left, top, boxW, boxH] = box;
if (
  box.length !== 4 || box.some((n) => !Number.isFinite(n) || n < 0) ||
  boxW <= 0 || boxH <= 0 || left + boxW > 100 || top + boxH > 100
) {
  console.error('--box needs left,top,width,height in percent, inside the photo. Example: 20,5,60,50');
  process.exit(1);
}

const all = (await readdir(folder)).sort();
const files = all.filter((f) => /\.(jpe?g|png|webp|avif|tiff?)$/i.test(f));
const heic = all.filter((f) => /\.hei[cf]$/i.test(f));
if (heic.length) console.warn(`Skipping ${heic.length} HEIC photo(s): convert them to JPG first.\n`);
if (!files.length) {
  console.error(`No photos in ${folder}\nAdd about 10 sky photos (JPG or PNG) and run this again.`);
  process.exit(1);
}

type Day = { name: string; stripe: RGB[]; thumb: string };
const THUMB_W = 120;
const THUMB_H = 160;

async function readDay(name: string): Promise<Day> {
  // Apply phone rotation and convert to sRGB before cropping.
  const { data, info } = await sharp(path.join(folder, name))
    .rotate().toColourspace('srgb').flatten({ background: '#fff' })
    .resize(1200, 1200, { fit: 'inside', withoutEnlargement: true })
    .png().toBuffer({ resolveWithObject: true });

  const crop = {
    left: Math.floor((info.width * left) / 100),
    top: Math.floor((info.height * top) / 100),
    width: Math.max(1, Math.floor((info.width * boxW) / 100)),
    height: Math.max(1, Math.floor((info.height * boxH) / 100)),
  };
  const raw = await sharp(data).extract(crop).resize(96, 240, { fit: 'fill' })
    .ensureAlpha().raw().toBuffer();
  const thumb = await sharp(data).resize(THUMB_W, THUMB_H, { fit: 'fill' }).jpeg().toBuffer();
  return { name, stripe: extractStripe(raw, 96, 240), thumb: thumb.toString('base64') };
}

const days: Day[] = [];
for (const f of files) days.push(await readDay(f));

// Report image: photos with the guide box on top, then one strip per boost level.
const GAP = 8;
const PAD = 32;
const STRIP_H = 240;
const width = PAD * 2 + Math.max(4, days.length) * (THUMB_W + GAP) - GAP;
const stripW = days.length * (THUMB_W + GAP) - GAP;
const rowH = STRIP_H + 44;
const height = PAD * 2 + THUMB_H + 28 + BOOSTS.length * rowH;
const label = (x: number, y: number, text: string, size = 14) =>
  `<text x="${x}" y="${y}" font-family="sans-serif" font-size="${size}" fill="#333">${text}</text>`;

let svg = '';
days.forEach((d, i) => {
  const x = PAD + i * (THUMB_W + GAP);
  svg += `<image x="${x}" y="${PAD}" width="${THUMB_W}" height="${THUMB_H}" href="data:image/jpeg;base64,${d.thumb}"/>`;
  svg += `<rect x="${x + (THUMB_W * left) / 100}" y="${PAD + (THUMB_H * top) / 100}" width="${(THUMB_W * boxW) / 100}" height="${(THUMB_H * boxH) / 100}" fill="none" stroke="#fff" stroke-width="2"/>`;
  svg += label(x, PAD + THUMB_H + 18, String(i + 1));
});
BOOSTS.forEach((boost, row) => {
  const y = PAD + THUMB_H + 28 + row * rowH;
  svg += label(PAD, y + 26, boost === 1 ? 'No boost' : `Boost ${boost}`, 16);
  days.forEach((d, i) => {
    const x0 = Math.round(PAD + (i * stripW) / days.length);
    const x1 = Math.round(PAD + ((i + 1) * stripW) / days.length);
    boostStripe(d.stripe, boost).forEach((c, k, s) => {
      const h = STRIP_H / s.length;
      svg += `<rect x="${x0}" y="${y + 36 + k * h}" width="${x1 - x0}" height="${h}" fill="rgb(${c})" shape-rendering="crispEdges"/>`;
    });
  });
});

const out = path.join(here, 'out', 'report.png');
await mkdir(path.dirname(out), { recursive: true });
await sharp(Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#fff"/>${svg}</svg>`,
)).png().toFile(out);

days.forEach((d, i) => console.log(`${String(i + 1).padStart(3)}  ${d.name}`));
if (days.length > 1) {
  console.log(`\nHow different the days look (0-100, under ${LOOKALIKE} is a lookalike):`);
  for (const boost of BOOSTS) {
    const s = days.map((d) => boostStripe(d.stripe, boost));
    const pairs = s.flatMap((a, i) =>
      s.slice(i + 1).map((b, j) => ({ i: i + 1, j: i + j + 2, d: stripeDistance(a, b) })),
    ).sort((p, q) => p.d - q.d);
    const mean = pairs.reduce((t, p) => t + p.d, 0) / pairs.length;
    const alike = pairs.filter((p) => p.d < LOOKALIKE).length;
    console.log(
      `  boost ${boost.toFixed(2)}  average ${mean.toFixed(1)}  lookalike pairs ${alike}/${pairs.length}` +
      `  closest: ${pairs[0].i} and ${pairs[0].j} (${pairs[0].d.toFixed(1)})`,
    );
  }
}
console.log(`\nReport: ${out}`);
