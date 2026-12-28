import { Directory, File, FileMode, Paths } from 'expo-file-system';

import { recordDay, type Database } from '@/storage/days';
import type { Day } from '@/storage/day';
import { discard, photoFile, photos } from '@/storage/photos';

import { backupName, LIST, photoPath, readList, writeList, type SavedDay } from './format';
import { readEntries, readEntry, ZipWriter, type Entry } from './zip';

/** Everything temporary goes here, so it can be cleared in one go. */
const folder = new Directory(Paths.cache, 'backup');

export class NoSpaceError extends Error {
  readonly needed: number;

  constructor(needed: number) {
    super('Not enough free space');
    this.needed = needed;
  }
}

/** Called before each photo. Return false to stop. */
type Progress = (done: number) => boolean;

/** Deletes temporary files from last time. */
export function clearBackups() {
  try {
    if (folder.exists) folder.delete();
  } catch (error) {
    // The phone clears its cache by itself when it needs the space.
    console.warn('Could not clear old backup files', error);
  }
}

/** Roughly how big the backup will be, in bytes. */
export const backupSize = (days: Day[]) =>
  days.reduce((sum, { photo }) => {
    const file = photoFile(photo);
    return sum + (file.exists ? file.size : 0);
  }, 0);

function checkSpace(needed: number) {
  // A little extra, so the phone isn't left completely full.
  const withMargin = needed + 20_000_000;
  if (Paths.availableDiskSpace < withMargin) throw new NoSpaceError(withMargin);
}

function newFile(name: string) {
  folder.create({ intermediates: true, idempotent: true });
  const file = new File(folder, name);
  file.create({ overwrite: true });
  return file;
}

/** Packs every day into one file. Returns null when stopped. */
export async function makeBackup(days: Day[], progress: Progress): Promise<File | null> {
  clearBackups();
  checkSpace(backupSize(days));

  const now = new Date();
  const file = newFile(backupName(now));
  const handle = file.open(FileMode.ReadWrite);
  try {
    const zip = new ZipWriter(handle);
    const localNow = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
    await zip.add(LIST, new TextEncoder().encode(writeList(days)), localNow);
    for (const [i, { day, photo, takenAt, utcOffset }] of days.entries()) {
      if (!progress(i)) return null;
      const source = photoFile(photo);
      // The colors are still worth saving if a photo has gone missing.
      if (source.exists) await zip.add(photoPath(day), await source.bytes(), new Date(takenAt + utcOffset * 60_000));
    }
    await zip.finish();
  } finally {
    handle.close();
  }
  return file;
}

export type OpenBackup = { file: File; days: SavedDay[]; entries: Map<string, Entry> };

/** Opens and checks a chosen file. Throws when it isn't a complete backup. */
export async function openBackup(picked: File): Promise<OpenBackup> {
  let file = picked;
  if (!picked.uri.startsWith('file:')) {
    // Android can hand over a file from the cloud, which can't be read out of order.
    clearBackups();
    checkSpace(picked.size);
    folder.create({ intermediates: true, idempotent: true });
    file = new File(folder, 'restore.zip');
    await picked.copy(file);
  }
  const handle = file.open(FileMode.ReadOnly);
  try {
    const entries = await readEntries(handle);
    const list = entries.get(LIST);
    if (!list) throw new Error('Not a Sky Strip backup');
    const days = readList(new TextDecoder().decode(await readEntry(handle, list)));
    return { file, days, entries };
  } finally {
    handle.close();
  }
}

/** Adds days from a backup. Returns the ones that worked, which are kept even if it's stopped. */
export async function restoreDays(
  db: Database,
  { file, entries }: OpenBackup,
  days: SavedDay[],
  progress: Progress,
): Promise<string[]> {
  checkSpace(days.reduce((sum, { day }) => sum + (entries.get(photoPath(day))?.size ?? 0), 0));
  const added: string[] = [];
  const handle = file.open(FileMode.ReadOnly);
  try {
    for (const [i, saved] of days.entries()) {
      if (!progress(i)) break;
      try {
        await restoreDay(saved);
        added.push(saved.day);
      } catch (error) {
        console.error(`Could not restore ${saved.day}`, error);
      }
    }
  } finally {
    handle.close();
  }
  return added;

  async function restoreDay(saved: SavedDay) {
    const entry = entries.get(photoPath(saved.day));
    if (!entry) {
      // Its photo was already missing when the backup was made. Keep the colors.
      const noFile = { store: async () => `${saved.day}-missing.jpg`, remove: photos.remove };
      await recordDay(db, noFile, { ...saved, photoUri: '' });
      return;
    }
    const bytes = await readEntry(handle, entry);
    const copy = newFile(`${saved.day}.jpg`);
    try {
      await copy.write(bytes);
      await recordDay(db, photos, { ...saved, photoUri: copy.uri });
    } finally {
      discard(copy.uri);
    }
  }
}
