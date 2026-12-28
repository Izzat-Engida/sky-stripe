import assert from 'node:assert/strict';
import { test } from 'node:test';

import { printOf, withDpi } from './prints.ts';

const screen = { width: 1080, height: 2400 };

test('the poster is A3 and gives every day the same whole number of dots', () => {
  const { width, height, dpi, strip } = printOf('poster', screen);
  assert.equal(Math.round((width / dpi!) * 25.4), 297);
  assert.equal(Math.round((height / dpi!) * 25.4), 420);
  assert.equal(strip.width % 365, 0);
  assert.equal(strip.x * 2 + strip.width, width);
});

test('the wallpaper and square post are filled edge to edge', () => {
  assert.deepEqual(printOf('wallpaper', screen).strip, { x: 0, y: 0, ...screen });
  assert.deepEqual(printOf('square', screen).strip, { x: 0, y: 0, width: 1080, height: 1080 });
});

test('the print size goes right after the PNG header, and changes nothing else', () => {
  const png = Uint8Array.from({ length: 100 }, (_, i) => i);
  const out = withDpi(png, 300);
  assert.equal(out.length, 121);
  assert.deepEqual([...out.subarray(0, 33), ...out.subarray(54)], [...png]);
  assert.equal(new DataView(out.buffer).getUint32(33 + 8), 11811);
});
