import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { RGB } from '../color/stripe.ts';
import type { Day } from '../storage/day.ts';
import { NewerBackupError, readList, writeList } from './format.ts';
import { crc32, readEntries, readEntry, ZipWriter, type Handle } from './zip.ts';

/** A file in memory that reads in small pieces, like a slow phone might. */
class MemoryFile implements Handle {
  bytes = new Uint8Array();
  offset = 0;
  get size() {
    return this.bytes.length;
  }
  async readBytes(length: number) {
    const part = this.bytes.slice(this.offset, this.offset + Math.min(length, 1000));
    this.offset += part.length;
    return part;
  }
  async writeBytes(more: Uint8Array) {
    const next = new Uint8Array(this.offset + more.length);
    next.set(this.bytes);
    next.set(more, this.offset);
    this.bytes = next;
    this.offset = next.length;
  }
}

const text = (value: string) => new TextEncoder().encode(value);
const photo = Uint8Array.from({ length: 5000 }, (_, i) => (i * 31) % 256);

async function pack() {
  const file = new MemoryFile();
  const zip = new ZipWriter(file);
  await zip.add('strip.json', text('{}'), new Date(Date.UTC(2027, 7, 14)));
  await zip.add('photos/2027-08-14.jpg', photo, new Date(Date.UTC(2027, 7, 14, 18, 42)));
  await zip.finish();
  return file;
}

test('the checksum is the standard one', () => {
  assert.equal(crc32(text('123456789')), 0xcbf43926);
});

test('files come back out of a backup the same', async () => {
  const file = await pack();
  const entries = await readEntries(file);
  assert.deepEqual([...entries.keys()], ['strip.json', 'photos/2027-08-14.jpg']);
  assert.deepEqual(await readEntry(file, entries.get('photos/2027-08-14.jpg')!), photo);
  assert.deepEqual(await readEntry(file, entries.get('strip.json')!), text('{}'));
});

test('damage is noticed', async () => {
  const file = await pack();
  const entry = (await readEntries(file)).get('photos/2027-08-14.jpg')!;
  file.bytes[entry.at + 200] ^= 1;
  await assert.rejects(readEntry(file, entry), /damaged/);
});

test('files that are not backups, or only half downloaded, are refused', async () => {
  for (const bytes of [new Uint8Array(), text('hello'), photo, (await pack()).bytes.slice(0, 4000)]) {
    const file = new MemoryFile();
    file.bytes = bytes;
    await assert.rejects(readEntries(file));
  }
});

const day = (key: string): Day => ({
  day: key,
  takenAt: 1818268920000,
  utcOffset: 180,
  stripe: Array.from({ length: 24 }, (_, i): RGB => [i, 255 - i, i * 10]),
  photo: `${key}-1.jpg`,
});

test('days come back with their colors, date and time', () => {
  const days = [day('2027-08-14'), day('2027-08-16')];
  const saved = days.map(({ photo: _, ...rest }) => rest);
  assert.deepEqual(readList(writeList(days)), saved);
  assert.deepEqual(readList(writeList(days.toReversed())), saved);
});

test('a list with anything wrong in it is refused whole', () => {
  const good = JSON.parse(writeList([day('2027-08-14')]));
  const broken = (change: object) => JSON.stringify({ ...good, days: [{ ...good.days[0], ...change }] });
  for (const change of [{ day: '2027-02-30' }, { day: '../../x' }, { colors: 'fff' }, { takenAt: null }])
    assert.throws(() => readList(broken(change)));
  assert.throws(() => readList('{"days":[]}'));
  assert.throws(() => readList(JSON.stringify({ ...good, version: 2 })), NewerBackupError);
});
