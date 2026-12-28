import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import type { RGB } from '@/color/stripe';

/** One day's 24 colors, top to bottom, filling the size it's given. */
export function StripeView({ stripe, style }: { stripe: RGB[]; style?: StyleProp<ViewStyle> }) {
  return (
    <View accessible={false} style={style}>
      {stripe.map(([r, g, b], i) => (
        <View key={i} style={[styles.color, { backgroundColor: `rgb(${r}, ${g}, ${b})` }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ color: { flex: 1 } });
