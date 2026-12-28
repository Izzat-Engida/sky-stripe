import assert from 'node:assert/strict';
import { test } from 'node:test';

import { AHEAD, changes, reminderTimes, timeText } from './plan.ts';

const EVENING = 18 * 60 + 30;
const morning = new Date(2027, 7, 14, 9);

test('times read like the rest of the app', () => {
  assert.equal(timeText(EVENING), '18:30');
  assert.equal(timeText(5), '00:05');
});

test('the first reminder is today when its time is still ahead', () => {
  const times = reminderTimes(morning, EVENING, false);
  assert.equal(times.length, AHEAD);
  assert.deepEqual(times[0], new Date(2027, 7, 14, 18, 30));
  assert.deepEqual(times[1], new Date(2027, 7, 15, 18, 30));
});

test('today is skipped once it has a photo, or its time has passed', () => {
  const tomorrow = new Date(2027, 7, 15, 18, 30);
  assert.deepEqual(reminderTimes(morning, EVENING, true)[0], tomorrow);
  assert.deepEqual(reminderTimes(new Date(2027, 7, 14, 18, 30), EVENING, false)[0], tomorrow);
});

test('every reminder is on its own day at the chosen time, into the next year', () => {
  const times = reminderTimes(new Date(2027, 11, 20, 9), EVENING, false);
  assert.equal(new Set(times.map((time) => time.toDateString())).size, AHEAD);
  for (const time of times) assert.equal(time.getHours() * 60 + time.getMinutes(), EVENING);
});

test('nothing changes when the right reminders are already waiting', () => {
  const wanted = reminderTimes(morning, EVENING, false);
  const waiting = changes(wanted, []).add.map(({ id }) => id);
  assert.deepEqual(changes(wanted, waiting), { add: [], cancel: [] });
});

test('taking today’s photo cancels today and adds one at the end', () => {
  const waiting = changes(reminderTimes(morning, EVENING, false), []).add.map(({ id }) => id);
  const { add, cancel } = changes(reminderTimes(morning, EVENING, true), waiting);
  assert.deepEqual(cancel, [waiting[0]]);
  assert.equal(add.length, 1);
});

test('turning reminders off cancels them all', () => {
  assert.deepEqual(changes([], ['reminder-1', 'reminder-2']), { add: [], cancel: ['reminder-1', 'reminder-2'] });
});
