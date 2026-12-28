import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  boostStripe, extractStripe, labToRgb, rgbToLab, STRIPE_COLORS, stripeDistance, type RGB,
} from './stripe.ts';

function image(width: number, height: number, color: (x: number, y: number) => RGB) {
  const px = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) px.set([...color(x, y), 255], (y * width + x) * 4);
  return px;
}
const BLUE: RGB = [90, 150, 220];

test('colors survive the round trip through OKLab', () => {
  for (const c of [[0, 0, 0], [255, 255, 255], [255, 0, 0], [0, 0, 255], BLUE] as RGB[])
    assert.deepEqual(labToRgb(rgbToLab(c)), c);
});

test('a gradient keeps its order, top to bottom', () => {
  const s = extractStripe(image(10, 240, (_, y) => [y, 100, 240 - y]), 10, 240);
  assert.equal(s.length, STRIPE_COLORS);
  for (let i = 1; i < s.length; i++) assert.ok(s[i][0] > s[i - 1][0]);
});

test('a dark wire across the sky does not change the stripe', () => {
  const s = extractStripe(image(20, 240, (x) => (x === 7 || x === 8 ? [10, 10, 10] : BLUE)), 20, 240);
  for (const c of s) assert.deepEqual(c, BLUE);
});

test('heights that do not divide by 24 still work', () => {
  assert.equal(extractStripe(image(3, 25, () => BLUE), 3, 25).length, STRIPE_COLORS);
});

test('boost separates similar skies and leaves gray gray', () => {
  const a: RGB[] = [[100, 150, 210]];
  const b: RGB[] = [[120, 155, 200]];
  assert.ok(stripeDistance(boostStripe(a, 1.3), boostStripe(b, 1.3)) > stripeDistance(a, b));
  const [r, g, bl] = boostStripe([[170, 170, 170]], 1.5)[0];
  assert.ok(Math.max(r, g, bl) - Math.min(r, g, bl) <= 1);
});
