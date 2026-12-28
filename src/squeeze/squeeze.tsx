import {
  Canvas,
  FilterMode,
  Group,
  Image,
  MipmapMode,
  Rect,
  type SkImage,
} from '@shopify/react-native-skia';
import * as Haptics from 'expo-haptics';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import {
  Easing,
  ReduceMotion,
  useAnimatedReaction,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import type { RGB } from '@/color/stripe';
import { daysBefore, daysInYear, parseKey } from '@/dates';
import type { Day } from '@/storage/day';
import { stripeImage, yearImage } from '@/strip/images';
import { YEAR_HEIGHT } from '@/strip/year-strip';
import { colors } from '@/theme';

import { COVERED, DOCKED, END, frameAt, type Box, type Layout } from './timeline';

type Scene = {
  /** The sky inside the guide box, and where that box is on screen. */
  sky: SkImage;
  from: Box;
  day: string;
  stripe: RGB[];
  /** This year's photographed days. Today's is left out if it's there. */
  days: Day[];
  /** Runs once the screen is covered, to swap the screen underneath. */
  onCovered: () => void;
};

const SqueezeContext = createContext<(scene: Scene) => void>(() => {});

/** Plays the squeeze over the whole app. */
export const useSqueeze = () => use(SqueezeContext);

export function SqueezeProvider({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  const [scene, setScene] = useState<Scene | null>(null);

  function play(next: Scene) {
    AccessibilityInfo.announceForAccessibility('Added to your strip');
    if (reduced) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      next.onCovered();
    } else {
      setScene(next);
    }
  }

  return (
    <SqueezeContext value={play}>
      <View style={styles.app}>
        {children}
        {scene ? <Squeeze scene={scene} onEnd={() => setScene(null)} /> : null}
      </View>
    </SqueezeContext>
  );
}

function Squeeze({ scene, onEnd }: { scene: Scene; onEnd: () => void }) {
  const screen = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const clock = useSharedValue(0);

  // Everything is measured once, so nothing shifts if the screen underneath changes.
  const [{ layout, column, year, stripe, dayCount }] = useState(() => {
    const { year: number, month, date } = parseKey(scene.day);
    const place = daysBefore(number, month, date);
    const total = daysInYear(number);
    const earlier = scene.days.filter(({ day }) => day < scene.day);
    const fit: Layout = {
      from: scene.from,
      to: { x: (place / total) * screen.width, y: insets.top, width: screen.width / total, height: YEAR_HEIGHT },
      hasEarlier: earlier.length > 0,
    };
    return {
      layout: fit,
      column: place,
      dayCount: total,
      year: yearImage(earlier, number),
      stripe: stripeImage(scene.stripe),
    };
  });

  const { onCovered } = scene;
  useEffect(() => {
    clock.set(
      withTiming(END, { duration: END, easing: Easing.linear, reduceMotion: ReduceMotion.Never }, (finished) => {
        if (finished) scheduleOnRN(onEnd);
      }),
    );
    // Plays once, when it appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useAnimatedReaction(
    () => clock.get() >= COVERED,
    (covered, before) => {
      if (covered && !before) scheduleOnRN(onCovered);
    },
  );
  useAnimatedReaction(
    () => clock.get() >= DOCKED,
    (docked, before) => {
      if (docked && !before) scheduleOnRN(Haptics.impactAsync, Haptics.ImpactFeedbackStyle.Light);
    },
  );

  const skip = () =>
    clock.set(
      withTiming(END, { duration: 160, easing: Easing.linear, reduceMotion: ReduceMotion.Never }, (finished) => {
        if (finished) scheduleOnRN(onEnd);
      }),
    );

  const frame = useDerivedValue(() => frameAt(clock.get(), layout));
  const dark = useDerivedValue(() => frame.get().dark);
  const waiting = useDerivedValue(() => (clock.get() >= COVERED ? 1 : 0));
  const recolor = useDerivedValue(() => frame.get().recolor);
  const earlierOpacity = useDerivedValue(() => frame.get().earlier.opacity);
  const today = useDerivedValue(() => {
    const { x, y, width, height } = frame.get().today;
    return [{ translateX: x }, { translateY: y }, { scaleX: width }, { scaleY: height }];
  });
  const earlier = useDerivedValue(() => {
    const { column: x, dayWidth, y, height } = frame.get().earlier;
    return [{ translateX: x - column * dayWidth }, { translateY: y }, { scaleX: dayWidth }, { scaleY: height }];
  });

  // Images are drawn one unit tall, and one unit wide per day, then scaled into place.
  return (
    <Pressable
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onPress={skip}
      style={StyleSheet.absoluteFill}
    >
      <Canvas style={styles.canvas}>
        {/* The year strip looks empty until its stripes land on it. */}
        <Rect x={0} y={layout.to.y} width={screen.width} height={layout.to.height} color={colors.empty} opacity={waiting} />
        <Rect x={0} y={0} width={screen.width} height={screen.height * 2} color={colors.darkroom} opacity={dark} />
        <Group transform={earlier} opacity={earlierOpacity}>
          <Image image={year} x={0} y={0} width={dayCount} height={1} fit="fill" sampling={CRISP} />
        </Group>
        <Group transform={today}>
          <Image image={scene.sky} x={0} y={0} width={1} height={1} fit="fill" sampling={SMOOTH} />
          <Image image={stripe} x={0} y={0} width={1} height={1} fit="fill" sampling={CRISP} opacity={recolor} />
        </Group>
      </Canvas>
    </Pressable>
  );
}

const CRISP = { filter: FilterMode.Nearest };
/** Mipmaps stop the photo shimmering as it gets thin. */
const SMOOTH = { filter: FilterMode.Linear, mipmap: MipmapMode.Linear };

const styles = StyleSheet.create({
  app: { flex: 1 },
  canvas: { flex: 1 },
});
