import { StyleSheet, View, type DimensionValue } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { GUIDE } from './guide';

const percent = (share: number): DimensionValue => `${share * 100}%`;

/** The guide box, drawn like a pencil line on a contact sheet. */
export function GuideFrame() {
  return (
    <View pointerEvents="none" style={styles.frame}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" style={styles.svg}>
        <Path
          d="M1 .6C33 1.4 66 .2 99.4 1C98.6 34 100.2 68 99 99.2C66 100 33 98.6 .8 99.4C1.6 67 .2 34 1 -1.4"
          fill="none"
          stroke="#fff"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    position: 'absolute',
    left: percent(GUIDE.left),
    top: percent(GUIDE.top),
    width: percent(GUIDE.width),
    height: percent(GUIDE.height),
  },
  svg: { overflow: 'visible' },
});
