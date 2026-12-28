import { DEFAULT_REMINDER, type Reminder } from '../reminder/plan.ts';
import type { Database } from './days.ts';

async function read<T>(db: Database, name: string): Promise<T | null> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE name = ?', name);
  return row ? JSON.parse(row.value) : null;
}

async function save(db: Database, name: string, value: unknown): Promise<void> {
  await db.runAsync('INSERT OR REPLACE INTO settings (name, value) VALUES (?, ?)', name, JSON.stringify(value));
}

export const getReminder = async (db: Database) => (await read<Reminder>(db, 'reminder')) ?? DEFAULT_REMINDER;
export const saveReminder = (db: Database, reminder: Reminder) => save(db, 'reminder', reminder);

/** The date a backup was last made, like 2027-08-14. */
export const getLastBackup = (db: Database) => read<string>(db, 'backup');
export const saveLastBackup = (db: Database, day: string) => save(db, 'backup', day);
