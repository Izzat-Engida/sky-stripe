import { ActivityIndicator, Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { colors, off, pressed, space, type } from '@/theme';

type Props = {
  label: string;
  onPress: () => void;
  /** An outline, for the less important of two buttons. */
  quiet?: boolean;
  /** Light, for the dark camera screen. */
  light?: boolean;
  /** Shows that it's working, and ignores taps. */
  busy?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({ label, onPress, quiet = false, light = false, busy = false, disabled = false, style }: Props) {
  const color = quiet || light ? colors.ink : colors.white;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy, disabled: disabled || busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed: down }) => [
        styles.button,
        quiet && styles.quiet,
        light && styles.light,
        down && pressed,
        disabled && off,
        style,
      ]}
    >
      {busy ? <ActivityIndicator color={color} /> : null}
      <Text accessibilityLiveRegion="polite" style={[styles.label, { color }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: 56,
    paddingVertical: space.sm,
    paddingHorizontal: space.lg,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.ink,
    backgroundColor: colors.ink,
  },
  quiet: { backgroundColor: 'transparent' },
  light: { borderColor: colors.light, backgroundColor: colors.light },
  label: { ...type.label, flexShrink: 1, textAlign: 'center', fontVariant: ['tabular-nums'] },
});
