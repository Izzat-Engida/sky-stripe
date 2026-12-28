import { DEFAULT_REMINDER, type Reminder } from '../reminder/plan.ts';
import type { Database } from './days.ts';

export async function getReminder(db: Database): Promise<Reminder> {
  const row = await db.getFirstAsync<{ value: string }>("SELECT value FROM settings WHERE name = 'reminder'");
  return row ? JSON.parse(row.value) : DEFAULT_REMINDER;
}

export async function saveReminder(db: Database, reminder: Reminder): Promise<void> {
  await db.runAsync(
    "INSERT OR REPLACE INTO settings (name, value) VALUES ('reminder', ?)",
    JSON.stringify(reminder),
  );
}
