import { AlphaType, Canvas, ColorType, FilterMode, Image, Skia } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';

import { daysBefore, daysInMonth, daysInYear, MONTHS, type Month } from '@/dates';
import type { Day } from '@/storage/day';
import { colors } from '@/theme';

import { monthAt, yearPixels } from './year-pixels';

/** Pixel rows per day. Enough for a smooth blend at any screen size. */
const ROWS = 192;

type Props = {
  shown: Month;
  days: Day[];
  width: number;
  height: number;
  onMonth: (month: number) => void;
  onStep: (step: 1 | -1) => void;
};

/** The whole year across the screen. Tap or drag along it to change the month. */
export function YearStrip({ shown, days, width, height, onMonth, onStep }: Props) {
  const { year, month } = shown;

  const image = useMemo(() => {
    const drawn = yearPixels(days, year, ROWS);
    return Skia.Image.MakeImage(
      { width: drawn.width, height: ROWS, colorType: ColorType.RGBA_8888, alphaType: AlphaType.Unpremul },
      Skia.Data.fromBytes(drawn.pixels),
      drawn.width * 4,
    );
  }, [days, year]);

  const choose = (event: GestureResponderEvent) => onMonth(monthAt(year, event.nativeEvent.pageX / width));
  const share = (count: number) => (count / daysInYear(year)) * width;

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={`${year} strip`}
      accessibilityValue={{ text: MONTHS[month] }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(event) => onStep(event.nativeEvent.actionName === 'increment' ? 1 : -1)}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderGrant={choose}
      onResponderMove={choose}
    >
      <View pointerEvents="none" style={[styles.strip, { height }]}>
        <Canvas style={{ width, height }}>
          {/* Nearest keeps each day's edges crisp. */}
          <Image
            image={image}
            x={0}
            y={0}
            width={width}
            height={height}
            fit="fill"
            sampling={{ filter: FilterMode.Nearest }}
          />
        </Canvas>
      </View>
      <View style={styles.track}>
        <View
          style={[styles.mark, { marginLeft: share(daysBefore(year, month)), width: share(daysInMonth(shown)) }]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { backgroundColor: colors.empty },
  track: { height: 12, paddingTop: 4 },
  mark: { height: 3, backgroundColor: colors.pencil },
});
