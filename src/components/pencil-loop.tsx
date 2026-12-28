import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors } from '@/theme';

/** A red pencil circle around its parent, like a pick on a contact sheet. */
export function PencilLoop() {
  return (
    <View pointerEvents="none" style={styles.loop}>
      <Svg width="100%" height="100%" viewBox="0 0 100 130" preserveAspectRatio="none" style={styles.svg}>
        <Path
          d="M61 5C28 1 6 24 5 62C4 101 24 126 52 125C81 124 97 96 95 60C93 26 72 4 38 9"
          fill="none"
          stroke={colors.pencil}
          strokeWidth={3}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  loop: { position: 'absolute', top: -8, right: -8, bottom: -8, left: -8 },
  svg: { overflow: 'visible' },
});
