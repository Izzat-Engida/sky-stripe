import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';

import type { RGB } from '../color/stripe.ts';
import { dayKey } from '../dates.ts';
import { clockTime, decodeStripe, encodeStripe, momentOf } from './day.ts';
import {
  deleteDay,
  getDay,
  getFirstDay,
  getYear,
  migrate,
  recordDay as record,
  type Database,
  type PhotoFiles,
} from './days.ts';
import { getReminder, saveReminder } from './settings.ts';

/** Node's own SQLite behind the same methods expo-sqlite has. */
async function openDatabase() {
  const sqlite = new DatabaseSync(':memory:');
  const db = {
    execAsync: async (sql: string) => sqlite.exec(sql),
    runAsync: async (sql: string, ...values: any[]) => sqlite.prepare(sql).run(...values),
    getFirstAsync: async (sql: string, ...values: any[]) => sqlite.prepare(sql).get(...values) ?? null,
    getAllAsync: async (sql: string, ...values: any[]) => sqlite.prepare(sql).all(...values),
  } as unknown as Database;
  await migrate(db);
  return db;
}

function fakePhotos() {
  const files = new Set<string>();
  let count = 0;
  return {
    files,
    store: async (_uri: string, day: string) => {
      const name = `${day}-${++count}.jpg`;
      files.add(name);
      return name;
    },
    remove: (name: string) => void files.delete(name),
  };
}

const recordDay = (
  db: Database,
  photos: PhotoFiles,
  { takenAt, ...photo }: { photoUri: string; stripe: RGB[]; takenAt: Date },
) => record(db, photos, { ...photo, ...momentOf(takenAt) });

const stripeOf = (color: RGB): RGB[] => Array.from({ length: 24 }, () => color);
const BLUE = stripeOf([9, 150, 255]);
const GRAY = stripeOf([128, 130, 0]);

test('a stripe survives being stored as text', () => {
  const stripe = Array.from({ length: 24 }, (_, i): RGB => [i, 255 - i, i * 10]);
  assert.equal(encodeStripe(stripe).length, 144);
  assert.deepEqual(decodeStripe(encodeStripe(stripe)), stripe);
});

test('a photo just after midnight belongs to the new day on the phone', () => {
  assert.equal(dayKey(new Date(2027, 0, 1, 0, 5)), '2027-01-01');
  assert.equal(dayKey(new Date(2027, 11, 31, 23, 59)), '2027-12-31');
});

test('the time shown stays the local time where the photo was taken', () => {
  const takenAt = Date.UTC(2027, 7, 14, 15, 42);
  assert.equal(clockTime({ takenAt, utcOffset: 180 }), '18:42');
  assert.equal(clockTime({ takenAt, utcOffset: -330 }), '10:12');
});

test('a saved day comes back the same', async () => {
  const db = await openDatabase();
  const saved = await recordDay(db, fakePhotos(), {
    photoUri: 'file:///tmp/a.jpg', stripe: BLUE, takenAt: new Date(2027, 7, 14, 18, 42),
  });
  assert.deepEqual(await getDay(db, '2027-08-14'), saved);
  assert.equal(clockTime(saved), '18:42');
  assert.equal(await getDay(db, '2027-08-15'), null);
});

test('a retake replaces the day and deletes the earlier photo', async () => {
  const db = await openDatabase();
  const photos = fakePhotos();
  const at = (hour: number) => new Date(2027, 2, 3, hour);
  await recordDay(db, photos, { photoUri: 'a', stripe: BLUE, takenAt: at(9) });
  const second = await recordDay(db, photos, { photoUri: 'b', stripe: GRAY, takenAt: at(10) });
  assert.deepEqual(await getYear(db, 2027), [second]);
  assert.deepEqual([...photos.files], [second.photo]);
});

test('a failed save keeps the earlier photo and cleans up the new one', async () => {
  const db = await openDatabase();
  const photos = fakePhotos();
  const takenAt = new Date(2027, 2, 3, 9);
  const first = await recordDay(db, photos, { photoUri: 'a', stripe: BLUE, takenAt });
  await assert.rejects(recordDay(db, photos, { photoUri: 'b', stripe: BLUE.slice(1), takenAt }));
  assert.deepEqual(await getDay(db, first.day), first);
  assert.deepEqual([...photos.files], [first.photo]);
});

test('a year holds only its own days, oldest first', async () => {
  const db = await openDatabase();
  const photos = fakePhotos();
  for (const takenAt of [new Date(2027, 11, 31), new Date(2028, 0, 1), new Date(2027, 0, 1), new Date(2026, 11, 31)])
    await recordDay(db, photos, { photoUri: 'a', stripe: BLUE, takenAt });
  assert.deepEqual((await getYear(db, 2027)).map((d) => d.day), ['2027-01-01', '2027-12-31']);
  assert.equal(await getFirstDay(db), '2026-12-31');
});

test('opening the app again keeps the saved days', async () => {
  const db = await openDatabase();
  await recordDay(db, fakePhotos(), { photoUri: 'a', stripe: BLUE, takenAt: new Date(2027, 0, 1) });
  await migrate(db);
  assert.equal((await getYear(db, 2027)).length, 1);
});

test('the reminder starts off, and a change is remembered', async () => {
  const db = await openDatabase();
  assert.deepEqual(await getReminder(db), { on: false, minutes: 18 * 60 });
  await saveReminder(db, { on: true, minutes: 7 * 60 });
  await saveReminder(db, { on: true, minutes: 17 * 60 + 45 });
  await migrate(db);
  assert.deepEqual(await getReminder(db), { on: true, minutes: 17 * 60 + 45 });
});

test('photos from before reminders existed survive the update', async () => {
  const db = await openDatabase();
  const saved = await recordDay(db, fakePhotos(), { photoUri: 'a', stripe: BLUE, takenAt: new Date(2026, 11, 28) });
  // Put the database back to how version 1 left it.
  await db.execAsync('DROP TABLE settings; PRAGMA user_version = 1');
  await migrate(db);
  assert.deepEqual(await getYear(db, 2026), [saved]);
  assert.equal((await getReminder(db)).on, false);
});

test('deleting a day removes its photo and leaves the others', async () => {
  const db = await openDatabase();
  const photos = fakePhotos();
  const first = await recordDay(db, photos, { photoUri: 'a', stripe: BLUE, takenAt: new Date(2027, 0, 1, 18) });
  const second = await recordDay(db, photos, { photoUri: 'b', stripe: GRAY, takenAt: new Date(2027, 0, 2, 18) });

  await deleteDay(db, photos, first);
  assert.equal(await getDay(db, first.day), null);
  assert.deepEqual((await getYear(db, 2027)).map(({ day }) => day), [second.day]);
  assert.deepEqual([...photos.files], [second.photo]);
});

test('a day that cannot be deleted keeps its photo', async () => {
  const db = await openDatabase();
  const photos = fakePhotos();
  const day = await recordDay(db, photos, { photoUri: 'a', stripe: BLUE, takenAt: new Date(2027, 0, 1, 18) });
  const broken = { ...db, runAsync: async () => Promise.reject(new Error('disk error')) } as unknown as Database;

  await assert.rejects(deleteDay(broken, photos, day));
  assert.deepEqual([...photos.files], [day.photo]);
});
