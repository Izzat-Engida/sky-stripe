import assert from 'node:assert/strict';
import { test } from 'node:test';

import { clockTime } from '../storage/day.ts';
import { firstChoice, takenAt, toggle, type Pick } from './choose.ts';

const now = new Date(2027, 7, 19, 12);
const taken = (DateTimeOriginal: unknown, more = {}) => takenAt({ DateTimeOriginal, ...more }, now);

test('a photo goes to the date and time on its own clock', () => {
  const plain = taken('2027:08:14 18:42:10');
  assert.equal(plain?.day, '2027-08-14');
  assert.equal(clockTime(plain!), '18:42');

  const abroad = taken('2027:08:14 23:50:00', { OffsetTimeOriginal: '-07:30' });
  assert.deepEqual(abroad, { day: '2027-08-14', utcOffset: -450, takenAt: Date.UTC(2027, 7, 15, 7, 20) });
  assert.equal(clockTime(abroad!), '23:50');
});

test('photos without a believable date are left out', () => {
  for (const date of [undefined, '', '0000:00:00 00:00:00', '2027:02:30 10:00:00', '2027:08:20 10:00:00', 'yesterday'])
    assert.equal(taken(date), null);
  assert.equal(takenAt(null, now), null);
  assert.equal(takenAt({ DateTime: '2027:08:14 18:42:10' }, now), null);
});

const pick = (uri: string, day: string, filled = false): Pick => ({ uri, day, filled, takenAt: 0, utcOffset: 0 });
const picks = [pick('a', '2027-01-01'), pick('b', '2027-01-01'), pick('c', '2027-01-02', true), pick('d', '2027-01-03')];

test('it starts with one photo for each missing day, and never replaces', () => {
  assert.deepEqual(firstChoice(picks), ['a', 'd']);
});

test('choosing another photo from the same day swaps them', () => {
  assert.deepEqual(toggle(picks, ['a', 'd'], 'b'), ['d', 'b']);
  assert.deepEqual(toggle(picks, ['a', 'd'], 'd'), ['a']);
  assert.deepEqual(toggle(picks, ['a'], 'c'), ['a', 'c']);
});
