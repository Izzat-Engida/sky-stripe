import { AlphaType, ColorType, Skia, type SkImage } from '@shopify/react-native-skia';
import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat, type ImageRef } from 'expo-image-manipulator';

import { extractStripe, type RGB } from '@/color/stripe';

import { guideCrop, type Size } from './guide';

/** Longest side of a saved photo. A year then takes megabytes, not gigabytes. */
const PHOTO_SIZE = 2048;

/** Sky pixels read per photo: 10 rows for each of the 24 colors. */
const SAMPLE: Size = { width: 96, height: 240 };

/** Width of the sky picture used by the squeeze animation. */
const SKY_WIDTH = 720;

export type ProcessedPhoto = {
  uri: string;
  stripe: RGB[];
  /** The sky inside the guide box. */
  sky: SkImage;
};

/** Turns a camera photo into the smaller photo we keep and its stripe. */
export async function processPhoto(uri: string, view: Size): Promise<ProcessedPhoto> {
  // Loading through the manipulator also turns the photo upright.
  const photo = await ImageManipulator.manipulate(uri, {
    maxWidth: PHOTO_SIZE,
    maxHeight: PHOTO_SIZE,
  }).renderAsync();

  const sky = await ImageManipulator.manipulate(photo)
    .crop(guideCrop(photo, view))
    .renderAsync();
  const sample = await ImageManipulator.manipulate(sky).resize(SAMPLE).renderAsync();
  const picture = await ImageManipulator.manipulate(sky)
    .resize({ width: SKY_WIDTH, height: Math.round((SKY_WIDTH * sky.height) / sky.width) })
    .renderAsync();

  const pixels = readPixels(await toSkia(sample));
  const saved = await photo.saveAsync({ format: SaveFormat.JPEG, compress: 0.85 });
  return {
    uri: saved.uri,
    stripe: extractStripe(pixels, SAMPLE.width, SAMPLE.height),
    sky: await toSkia(picture),
  };
}

async function toSkia(image: ImageRef): Promise<SkImage> {
  // PNG keeps the colors exact on the way to Skia.
  const file = new File((await image.saveAsync({ format: SaveFormat.PNG })).uri);
  const bytes = await file.bytes();
  file.delete();

  const decoded = Skia.Image.MakeImageFromEncoded(Skia.Data.fromBytes(bytes));
  if (!decoded) throw new Error('Could not decode the photo');
  return decoded;
}

function readPixels(image: SkImage): Uint8Array {
  const surface = Skia.Surface.MakeOffscreen(SAMPLE.width, SAMPLE.height);
  if (!surface) throw new Error('Could not read the photo’s colors');

  // Drawing converts wide-color photos to the sRGB values that stripes use.
  const canvas = surface.getCanvas();
  canvas.drawImage(image, 0, 0);
  surface.flush();
  const pixels = canvas.readPixels(0, 0, {
    ...SAMPLE,
    colorType: ColorType.RGBA_8888,
    alphaType: AlphaType.Unpremul,
  });
  if (!(pixels instanceof Uint8Array)) throw new Error('Could not read the photo’s colors');
  return pixels;
}
