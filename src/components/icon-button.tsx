import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';

import { colors, off, pressed, touch } from '@/theme';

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
      style={({ pressed: down }) => [styles.base, filled && styles.filled, down && pressed, disabled && off]}
    >
      <Icon size={24} strokeWidth={1.5} color={filled ? colors.white : color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { width: touch, height: touch, alignItems: 'center', justifyContent: 'center' },
  filled: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.ink },
});
