import { Directory, File, Paths } from 'expo-file-system';

import type { PhotoFiles } from './days.ts';

const folder = new Directory(Paths.document, 'photos');

export const photoFile = (name: string) => new File(folder, name);

/** Full address of a saved photo, for showing it on screen. */
export const photoUri = (name: string): string => photoFile(name).uri;

/** Deletes a temporary copy. Never touches anything outside the app's cache. */
export function discard(uri: string) {
  if (!uri.startsWith(Paths.cache.uri)) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch (error) {
    // The phone clears its cache by itself when it needs the space.
    console.warn('Could not delete a temporary file', error);
  }
}

export const photos: PhotoFiles = {
  async store(sourceUri, day) {
    folder.create({ intermediates: true, idempotent: true });
    // A new name each time, so a retake never overwrites the earlier photo.
    const name = `${day}-${Date.now()}.jpg`;
    await new File(sourceUri).copy(new File(folder, name));
    return name;
  },

  remove(name) {
    try {
      const file = new File(folder, name);
      if (file.exists) file.delete();
    } catch (error) {
      // The day is already saved. A leftover file only wastes a little space.
      console.warn(`Could not delete the photo ${name}`, error);
    }
  },
};
