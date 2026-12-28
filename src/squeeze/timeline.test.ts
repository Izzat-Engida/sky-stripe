import assert from 'node:assert/strict';
import { test } from 'node:test';

import { DOCKED, END, frameAt, type Layout } from './timeline.ts';

const layout: Layout = {
  from: { x: 58.5, y: 139, width: 273, height: 343 },
  to: { x: 230 * (390 / 365), y: 0, width: 390 / 365, height: 119 },
  hasEarlier: true,
};
const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.001, `${a} is not ${b}`);

test('it starts as the photo in the guide box', () => {
  const first = frameAt(0, layout);
  assert.deepEqual(first.today, layout.from);
  assert.equal(first.dark, 0);
  assert.equal(first.recolor, 0);
  assert.equal(first.earlier.opacity, 0);
});

test('it ends exactly on today’s place in the year strip', () => {
  const last = frameAt(END, layout);
  for (const side of ['x', 'y', 'width', 'height'] as const) close(last.today[side], layout.to[side]);
  close(last.earlier.column, layout.to.x);
  close(last.earlier.dayWidth, layout.to.width);
  assert.equal(last.dark, 0);
  assert.equal(last.recolor, 1);
});

test('when docked, today touches yesterday', () => {
  const { today, earlier } = frameAt(DOCKED, layout);
  close(today.x, earlier.column);
  close(today.width, earlier.dayWidth);
});

test('nothing jumps between frames', () => {
  for (const hasEarlier of [true, false]) {
    let before = frameAt(0, { ...layout, hasEarlier });
    for (let time = 1; time <= END; time++) {
      const now = frameAt(time, { ...layout, hasEarlier });
      for (const side of ['x', 'y', 'width', 'height'] as const)
        assert.ok(Math.abs(now.today[side] - before.today[side]) < 3, `${side} jumps at ${time} ms`);
      before = now;
    }
  }
});

test('the first stripe of a year squeezes without sliding', () => {
  const alone = { ...layout, hasEarlier: false };
  close(frameAt(750, alone).today.x, frameAt(DOCKED, alone).today.x);
});
