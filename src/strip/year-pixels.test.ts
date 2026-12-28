import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { RGB } from '../color/stripe.ts';
import { monthAt, spanPixels, yearPixels } from './year-pixels.ts';

const stripe = Array.from({ length: 24 }, (_, i): RGB => [i * 10, 100, 200]);

test('each day lands in its own column and other days stay empty', () => {
  const { pixels, width } = yearPixels([{ day: '2027-02-01', stripe }], 2027, 24);
  assert.equal(width, 365);
  const at = (x: number, y: number) => [...pixels.slice((y * width + x) * 4, (y * width + x) * 4 + 4)];
  assert.deepEqual(at(31, 0), [0, 100, 200, 255]);
  assert.deepEqual(at(31, 23), [230, 100, 200, 255]);
  assert.deepEqual(at(30, 0), [0, 0, 0, 0]);
  assert.deepEqual(at(32, 0), [0, 0, 0, 0]);
});

test('a taller drawing blends smoothly between the 24 colors', () => {
  const { pixels, width } = yearPixels([{ day: '2028-12-31', stripe }], 2028, 96);
  assert.equal(width, 366);
  let before = -1;
  for (let y = 0; y < 96; y++) {
    const red = pixels[(y * width + 365) * 4];
    assert.ok(red >= before && red - before <= 4);
    before = red;
  }
});

test('a point on the strip finds its month', () => {
  assert.equal(monthAt(2027, 0), 0);
  assert.equal(monthAt(2027, 30.9 / 365), 0);
  assert.equal(monthAt(2027, 31.1 / 365), 1);
  assert.equal(monthAt(2027, 1), 11);
  assert.equal(monthAt(2027, -0.2), 0);
});

test('a print runs from the first photo to the last, gaps included', () => {
  const stripe = Array.from({ length: 24 }, (): [number, number, number] => [10, 20, 30]);
  const { pixels, width } = spanPixels([{ day: '2027-03-01', stripe }, { day: '2027-03-04', stripe }], 1);
  assert.equal(width, 4);
  assert.deepEqual([0, 1, 2, 3].map((x) => pixels[x * 4 + 3]), [255, 0, 0, 255]);
});
