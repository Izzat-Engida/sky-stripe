import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';

import { colors, touch } from '@/theme';

type Props = {
  label: string;
  icon: LucideIcon;
  onPress: () => void;
  color?: string;
  /** A filled circle, for a screen's one main action. */
  filled?: boolean;
  disabled?: boolean;
};

export function IconButton({ label, icon: Icon, onPress, color = colors.ink, filled = false, disabled = false }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.base, filled && styles.filled, pressed && styles.pressed, disabled && styles.off]}
    >
      <Icon size={24} strokeWidth={1.5} color={filled ? colors.white : color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { width: touch, height: touch, alignItems: 'center', justifyContent: 'center' },
  filled: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.ink },
  pressed: { opacity: 0.6 },
  off: { opacity: 0.38 },
});
