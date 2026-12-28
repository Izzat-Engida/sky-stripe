import assert from 'node:assert/strict';
import { test } from 'node:test';

import { addMonths, compareMonths, daysBefore, daysInMonth, daysInYear, weekday } from './dates.ts';

test('years and months have the right number of days', () => {
  assert.equal(daysInYear(2027), 365);
  assert.equal(daysInYear(2028), 366);
  assert.equal(daysInMonth({ year: 2027, month: 1 }), 28);
  assert.equal(daysInMonth({ year: 2028, month: 1 }), 29);
  assert.equal(daysInMonth({ year: 2027, month: 11 }), 31);
});

test('a date knows its place in the year and its weekday', () => {
  assert.equal(daysBefore(2027, 0, 1), 0);
  assert.equal(daysBefore(2027, 11, 31), 364);
  assert.equal(weekday('2027-01-01'), 'Friday');
  assert.equal(weekday('2027-08-14'), 'Saturday');
});

test('moving by a month crosses into the next and previous year', () => {
  assert.deepEqual(addMonths({ year: 2027, month: 0 }, -1), { year: 2026, month: 11 });
  assert.deepEqual(addMonths({ year: 2027, month: 11 }, 1), { year: 2028, month: 0 });
  assert.ok(compareMonths({ year: 2026, month: 11 }, { year: 2027, month: 0 }) < 0);
});
