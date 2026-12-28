/**
 * Reads and writes ZIP files without compressing: photos are JPEGs, which don't
 * get smaller. Any computer can open the result. Works on one file at a time,
 * so a whole year never has to fit in memory.
 */

/** The parts of an expo-file-system FileHandle used here. */
export type Handle = {
  offset: number | null;
  readonly size: number | null;
  readBytes(length: number): Promise<Uint8Array>;
  writeBytes(bytes: Uint8Array): Promise<void>;
};

export type Entry = { name: string; size: number; crc: number; at: number };

const LOCAL = 0x04034b50;
const CENTRAL = 0x02014b50;
const END = 0x06054b50;
const LOCAL_SIZE = 30;
const CENTRAL_SIZE = 46;
const END_SIZE = 22;
const VERSION = 20;
const UTF8 = 0x0800;
/** Beyond these, a ZIP needs another format. A strip is far smaller. */
const MAX_BYTES = 0xffffffff;
const MAX_ENTRIES = 0xffff;

const TABLE = Int32Array.from({ length: 256 }, (_, n) => {
  for (let bit = 0; bit < 8; bit++) n = n & 1 ? (n >>> 1) ^ 0xedb88320 : n >>> 1;
  return n;
});

/** The checksum ZIP files use to notice damage. */
export function crc32(bytes: Uint8Array): number {
  const table = TABLE;
  let crc = -1;
  for (let i = 0; i < bytes.length; i++) crc = table[(crc ^ bytes[i]) & 255] ^ (crc >>> 8);
  return ~crc >>> 0;
}

/** Little-endian numbers, as [value, bytes] pairs, followed by the name. */
function record(fields: [value: number, bytes: 2 | 4][], name: Uint8Array = new Uint8Array()): Uint8Array {
  const size = fields.reduce((sum, [, bytes]) => sum + bytes, 0);
  const out = new Uint8Array(size + name.length);
  const view = new DataView(out.buffer);
  let at = 0;
  for (const [value, bytes] of fields) {
    if (bytes === 2) view.setUint16(at, value, true);
    else view.setUint32(at, value, true);
    at += bytes;
  }
  out.set(name, size);
  return out;
}

export class ZipWriter {
  private at = 0;
  private entries: { name: Uint8Array; fields: [number, 2 | 4][]; size: number; at: number }[] = [];
  private file: Handle;

  constructor(file: Handle) {
    this.file = file;
  }

  /** `date` is read in UTC, so pass the local time as if it were UTC. */
  async add(name: string, bytes: Uint8Array, date: Date): Promise<void> {
    const encoded = new TextEncoder().encode(name);
    const time = (date.getUTCHours() << 11) | (date.getUTCMinutes() << 5) | (date.getUTCSeconds() >> 1);
    const day =
      (Math.max(0, date.getUTCFullYear() - 1980) << 9) | ((date.getUTCMonth() + 1) << 5) | date.getUTCDate();
    const fields: [number, 2 | 4][] = [
      [VERSION, 2],
      [UTF8, 2],
      [0, 2], // not compressed
      [time, 2],
      [day, 2],
      [crc32(bytes), 4],
      [bytes.length, 4],
      [bytes.length, 4],
      [encoded.length, 2],
      [0, 2],
    ];
    this.entries.push({ name: encoded, fields, size: bytes.length, at: this.at });
    if (this.entries.length > MAX_ENTRIES) throw new Error('Too many files for a ZIP');
    await this.write(record([[LOCAL, 4], ...fields], encoded));
    await this.write(bytes);
  }

  /** Writes the list of files. Without it the ZIP can't be opened. */
  async finish(): Promise<void> {
    const start = this.at;
    for (const { name, fields, at } of this.entries) {
      await this.write(
        record([[CENTRAL, 4], [VERSION, 2], ...fields, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]], name),
      );
    }
    const count = this.entries.length;
    await this.write(
      record([[END, 4], [0, 2], [0, 2], [count, 2], [count, 2], [this.at - start, 4], [start, 4], [0, 2]]),
    );
  }

  private async write(bytes: Uint8Array) {
    if (this.at + bytes.length > MAX_BYTES) throw new Error('Too large for a ZIP');
    await this.file.writeBytes(bytes);
    this.at += bytes.length;
  }
}

async function readAt(file: Handle, at: number, length: number): Promise<Uint8Array> {
  if (at < 0 || at + length > (file.size ?? 0)) throw new Error('The ZIP is cut short');
  file.offset = at;
  const out = new Uint8Array(length);
  let done = 0;
  while (done < length) {
    const part = await file.readBytes(length - done);
    if (part.length === 0) throw new Error('The ZIP is cut short');
    out.set(part, done);
    done += part.length;
  }
  return out;
}

const viewOf = (bytes: Uint8Array) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

/** Lists the files in a ZIP. */
export async function readEntries(file: Handle): Promise<Map<string, Entry>> {
  const size = file.size ?? 0;
  // The end record comes last, except for an optional comment of up to 64 KB.
  const tail = viewOf(await readAt(file, Math.max(0, size - END_SIZE - 0xffff), Math.min(size, END_SIZE + 0xffff)));
  let end = tail.byteLength - END_SIZE;
  while (end >= 0 && tail.getUint32(end, true) !== END) end--;
  if (end < 0) throw new Error('Not a ZIP');

  const count = tail.getUint16(end + 10, true);
  const list = viewOf(await readAt(file, tail.getUint32(end + 16, true), tail.getUint32(end + 12, true)));
  const entries = new Map<string, Entry>();
  for (let i = 0, at = 0; i < count; i++) {
    if (at + CENTRAL_SIZE > list.byteLength || list.getUint32(at, true) !== CENTRAL) throw new Error('Damaged ZIP');
    const nameLength = list.getUint16(at + 28, true);
    const next = at + CENTRAL_SIZE + nameLength + list.getUint16(at + 30, true) + list.getUint16(at + 32, true);
    if (next > list.byteLength) throw new Error('Damaged ZIP');
    const name = new TextDecoder().decode(new Uint8Array(list.buffer, list.byteOffset + at + CENTRAL_SIZE, nameLength));
    // Compressed files were packed by another program, so they aren't ours.
    if (list.getUint16(at + 10, true) === 0) {
      entries.set(name, {
        name,
        crc: list.getUint32(at + 16, true),
        size: list.getUint32(at + 24, true),
        at: list.getUint32(at + 42, true),
      });
    }
    at = next;
  }
  return entries;
}

/** Reads one file, and throws if it was damaged. */
export async function readEntry(file: Handle, { name, size, crc, at }: Entry): Promise<Uint8Array> {
  const header = viewOf(await readAt(file, at, LOCAL_SIZE));
  if (header.getUint32(0, true) !== LOCAL) throw new Error(`Damaged ZIP at ${name}`);
  const start = at + LOCAL_SIZE + header.getUint16(26, true) + header.getUint16(28, true);
  const bytes = await readAt(file, start, size);
  if (crc32(bytes) !== crc) throw new Error(`${name} is damaged`);
  return bytes;
}
