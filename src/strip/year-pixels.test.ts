import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { RGB } from '../color/stripe.ts';
import { monthAt, yearPixels } from './year-pixels.ts';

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
