import assert from 'node:assert/strict';
import { test } from 'node:test';

import { GUIDE, guideCrop } from './guide.ts';

const VIEW = { width: 390, height: 520 };

test('a photo shaped like the camera view uses the box directly', () => {
  assert.deepEqual(guideCrop({ width: 3000, height: 4000 }, VIEW), {
    originX: 3000 * GUIDE.left,
    originY: 4000 * GUIDE.top,
    width: 3000 * GUIDE.width,
    height: 4000 * GUIDE.height,
  });
});

test('parts of the photo that were off screen are skipped', () => {
  // A tall 9:16 photo: the view shows only the middle of its height.
  const crop = guideCrop({ width: 1080, height: 1920 }, VIEW);
  assert.deepEqual(crop, { originX: 162, originY: 240 + 86, width: 756, height: 950 });
  // A wide photo: the view shows only the middle of its width.
  assert.equal(guideCrop({ width: 4000, height: 3000 }, VIEW).originX, 875 + 338);
});

test('the crop never leaves the photo', () => {
  for (let width = 500; width < 560; width++) {
    const photo = { width, height: 701 };
    const crop = guideCrop(photo, { width: 393.3, height: 524.4 });
    assert.ok(crop.originX >= 0 && crop.originX + crop.width <= photo.width);
    assert.ok(crop.originY >= 0 && crop.originY + crop.height <= photo.height);
  }
});
