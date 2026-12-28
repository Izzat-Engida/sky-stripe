import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, off, pressed, touch, type } from '@/theme';

type Props = { label: string; onPress: () => void; color?: string; disabled?: boolean };

/** Words that can be tapped, for the choice beside a main button. */
export function TextButton({ label, onPress, color = colors.ink, disabled = false }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed: down }) => [styles.button, down && pressed, disabled && off]}
    >
      <Text style={[styles.label, { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: touch, minWidth: touch, justifyContent: 'center' },
  label: type.label,
});
