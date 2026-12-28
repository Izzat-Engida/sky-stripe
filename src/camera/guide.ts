export type Size = { width: number; height: number };

/** The guide box, as a share of the camera view. */
export const GUIDE = { left: 0.15, top: 0.06, width: 0.7, height: 0.66 } as const;

/**
 * Finds the guide box inside the photo. The camera view fills its space and
 * hides whatever doesn't fit, so the photo can hold more than was on screen.
 */
export function guideCrop(photo: Size, view: Size) {
  const scale = Math.max(view.width / photo.width, view.height / photo.height);
  const seen = { width: view.width / scale, height: view.height / scale };
  const originX = Math.round((photo.width - seen.width) / 2 + GUIDE.left * seen.width);
  const originY = Math.round((photo.height - seen.height) / 2 + GUIDE.top * seen.height);
  return {
    originX,
    originY,
    width: Math.min(photo.width - originX, Math.round(GUIDE.width * seen.width)),
    height: Math.min(photo.height - originY, Math.round(GUIDE.height * seen.height)),
  };
}
