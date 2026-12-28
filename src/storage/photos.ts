import { Directory, File, Paths } from 'expo-file-system';

import type { PhotoFiles } from './days.ts';

const folder = new Directory(Paths.document, 'photos');

/** Full address of a saved photo, for showing it on screen. */
export function photoUri(name: string): string {
  return new File(folder, name).uri;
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
