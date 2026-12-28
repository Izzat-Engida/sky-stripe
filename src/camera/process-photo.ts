import { AlphaType, ColorType, Skia } from '@shopify/react-native-skia';
import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat, type ImageRef } from 'expo-image-manipulator';

import { extractStripe, type RGB } from '@/color/stripe';

import { guideCrop, type Size } from './guide';

/** Longest side of a saved photo. A year then takes megabytes, not gigabytes. */
const PHOTO_SIZE = 2048;

/** Sky pixels read per photo: 10 rows for each of the 24 colors. */
const SAMPLE: Size = { width: 96, height: 240 };

/** Turns a camera photo into the smaller photo we keep and its stripe. */
export async function processPhoto(uri: string, view: Size): Promise<{ uri: string; stripe: RGB[] }> {
  // Loading through the manipulator also turns the photo upright.
  const photo = await ImageManipulator.manipulate(uri, {
    maxWidth: PHOTO_SIZE,
    maxHeight: PHOTO_SIZE,
  }).renderAsync();

  const sky = await ImageManipulator.manipulate(photo)
    .crop(guideCrop(photo, view))
    .resize(SAMPLE)
    .renderAsync();

  const pixels = await readPixels(sky);
  const saved = await photo.saveAsync({ format: SaveFormat.JPEG, compress: 0.85 });
  return { uri: saved.uri, stripe: extractStripe(pixels, SAMPLE.width, SAMPLE.height) };
}

async function readPixels(image: ImageRef): Promise<Uint8Array> {
  // PNG keeps the colors exact on the way to Skia.
  const file = new File((await image.saveAsync({ format: SaveFormat.PNG })).uri);
  const bytes = await file.bytes();
  file.delete();

  const decoded = Skia.Image.MakeImageFromEncoded(Skia.Data.fromBytes(bytes));
  const surface = Skia.Surface.MakeOffscreen(SAMPLE.width, SAMPLE.height);
  if (!decoded || !surface) throw new Error('Could not decode the photo');

  // Drawing converts wide-color photos to the sRGB values that stripes use.
  const canvas = surface.getCanvas();
  canvas.drawImage(decoded, 0, 0);
  surface.flush();
  const pixels = canvas.readPixels(0, 0, {
    ...SAMPLE,
    colorType: ColorType.RGBA_8888,
    alphaType: AlphaType.Unpremul,
  });
  if (!(pixels instanceof Uint8Array)) throw new Error('Could not read the photo’s colors');
  return pixels;
}
