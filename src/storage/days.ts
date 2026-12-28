import type { SQLiteDatabase } from 'expo-sqlite';

import type { RGB } from '../color/stripe.ts';
import { decodeStripe, encodeStripe, type Day, type Moment } from './day.ts';

export type Database = Pick<SQLiteDatabase, 'execAsync' | 'runAsync' | 'getFirstAsync' | 'getAllAsync'>;

/** Where photo files live. The app uses `photos.ts`; tests use a stand-in. */
export type PhotoFiles = {
  /** Copies a photo into the app and returns its new file name. */
  store(sourceUri: string, day: string): Promise<string>;
  remove(name: string): void;
};

type Row = { day: string; taken_at: number; utc_offset: number; colors: string; photo: string };

const toDay = (row: Row): Day => ({
  day: row.day,
  takenAt: row.taken_at,
  utcOffset: row.utc_offset,
  stripe: decodeStripe(row.colors),
  photo: row.photo,
});

/** Brings the database up to date. Add new versions below; never edit an old one. */
export async function migrate(db: Database): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;

  if (version < 1) {
    await db.execAsync(`
      BEGIN;
      CREATE TABLE days (
        day TEXT PRIMARY KEY NOT NULL,
        taken_at INTEGER NOT NULL,
        utc_offset INTEGER NOT NULL,
        colors TEXT NOT NULL CHECK (length(colors) = 144),
        photo TEXT NOT NULL
      ) WITHOUT ROWID;
      PRAGMA user_version = 1;
      COMMIT;
    `);
  }
  if (version < 2) {
    await db.execAsync(`
      BEGIN;
      CREATE TABLE settings (name TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL) WITHOUT ROWID;
      PRAGMA user_version = 2;
      COMMIT;
    `);
  }
}

export async function getDay(db: Database, day: string): Promise<Day | null> {
  const row = await db.getFirstAsync<Row>('SELECT * FROM days WHERE day = ?', day);
  return row ? toDay(row) : null;
}

/** Deletes a day, and then its photo. The day goes first, so a failure never leaves a day without its photo. */
export async function deleteDay(db: Database, photos: PhotoFiles, { day, photo }: Pick<Day, 'day' | 'photo'>) {
  await db.runAsync('DELETE FROM days WHERE day = ?', day);
  photos.remove(photo);
}

/** The very first photographed day, or null before there is one. */
export async function getFirstDay(db: Database): Promise<string | null> {
  const row = await db.getFirstAsync<{ day: string }>('SELECT day FROM days ORDER BY day LIMIT 1');
  return row?.day ?? null;
}

/** Every photographed day there is, oldest first. */
export async function getAllDays(db: Database): Promise<Day[]> {
  return (await db.getAllAsync<Row>('SELECT * FROM days ORDER BY day')).map(toDay);
}

/** Every photographed day in a year, oldest first. */
export async function getYear(db: Database, year: number): Promise<Day[]> {
  const rows = await db.getAllAsync<Row>(
    'SELECT * FROM days WHERE day BETWEEN ? AND ? ORDER BY day',
    `${year}-01-01`,
    `${year}-12-31`,
  );
  return rows.map(toDay);
}

/**
 * Saves a photo and its stripe, replacing any earlier photo from the same day.
 * The old photo is deleted last, so a failure at any point never loses it.
 */
export async function recordDay(
  db: Database,
  photos: PhotoFiles,
  { photoUri, stripe, day, takenAt, utcOffset }: Moment & { photoUri: string; stripe: RGB[] },
): Promise<Day> {
  const earlier = await getDay(db, day);
  const record: Day = {
    day,
    takenAt,
    utcOffset,
    stripe,
    photo: await photos.store(photoUri, day),
  };

  try {
    await db.runAsync(
      'INSERT OR REPLACE INTO days (day, taken_at, utc_offset, colors, photo) VALUES (?, ?, ?, ?, ?)',
      record.day,
      record.takenAt,
      record.utcOffset,
      encodeStripe(stripe),
      record.photo,
    );
  } catch (error) {
    photos.remove(record.photo);
    throw error;
  }

  if (earlier) photos.remove(earlier.photo);
  return record;
}
