/**
 * The squeeze, as a function of time. Everything on screen follows from one
 * clock, so it can be skipped, and the last frame matches the year strip exactly.
 */

export type Box = { x: number; y: number; width: number; height: number };

export type Layout = {
  /** The guide box on screen, where the sky starts. */
  from: Box;
  /** Today's stripe in the year strip, where it ends. */
  to: Box;
  /** Whether there are earlier stripes this year to sit beside. */
  hasEarlier: boolean;
};

/** Milliseconds. Steps overlap so the movement never stops dead. */
export const TIMES = {
  dim: [0, 180],
  squeeze: [120, 720],
  recolor: [380, 700],
  earlier: [560, 820],
  dock: [800, 1140],
  zoom: [1340, 2040],
  reveal: [1440, 1940],
} as const;

export const COVERED = TIMES.dim[1];
export const DOCKED = TIMES.dock[1];
export const END = TIMES.zoom[1];

/** Width of a stripe up close, and the space today's stripe closes when it docks. */
const CLOSE_WIDTH = 16;
const DOCK_GAP = 44;

function progress(time: number, [start, end]: readonly [number, number]) {
  'worklet';
  return Math.min(1, Math.max(0, (time - start) / (end - start)));
}

function easeOut(t: number) {
  'worklet';
  return 1 - (1 - t) ** 4;
}

function easeInOut(t: number) {
  'worklet';
  return t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2;
}

function mix(from: number, to: number, t: number) {
  'worklet';
  return from + (to - from) * t;
}

export function frameAt(time: number, { from, to, hasEarlier }: Layout) {
  'worklet';
  const squeeze = easeInOut(progress(time, TIMES.squeeze));
  const dock = easeInOut(progress(time, TIMES.dock));
  const zoom = easeInOut(progress(time, TIMES.zoom));
  const arrive = easeOut(progress(time, TIMES.earlier));

  // Shrinking by equal ratios looks like steady movement away from the strip.
  const width = CLOSE_WIDTH * (to.width / CLOSE_WIDTH) ** zoom;
  const away = (CLOSE_WIDTH - width) / (CLOSE_WIDTH - to.width);

  const gap = hasEarlier ? DOCK_GAP : 0;
  const center = from.x + from.width / 2 - CLOSE_WIDTH / 2;
  const docked = center - gap;
  // Where today's column belongs. Earlier days are laid out leftward from here.
  const column = mix(docked, to.x, away);
  const y = mix(from.y, to.y, zoom);
  const height = mix(from.height, to.height, zoom);

  return {
    dark: progress(time, TIMES.dim) * (1 - progress(time, TIMES.reveal)),
    recolor: progress(time, TIMES.recolor),
    today: {
      x: squeeze < 1 ? mix(from.x, center, squeeze) : column + gap * (1 - dock),
      y,
      width: squeeze < 1 ? mix(from.width, CLOSE_WIDTH, squeeze) : width,
      height,
    },
    earlier: { column: column - 24 * (1 - arrive), dayWidth: width, y, height, opacity: arrive },
  };
}
