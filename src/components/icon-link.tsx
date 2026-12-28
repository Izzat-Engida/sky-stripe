import { Link, type Href } from 'expo-router';
import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';

import { colors, touch } from '@/theme';

type Props = {
  href: Href;
  label: string;
  icon: LucideIcon;
  /** A filled circle, for a screen's one main action. */
  filled?: boolean;
  /** Runs just before the screen changes. */
  onPress?: () => void;
};

export function IconLink({ href, label, icon: Icon, filled = false, onPress }: Props) {
  return (
    <Link href={href} onPress={onPress} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        style={StyleSheet.flatten([styles.base, filled && styles.filled])}
      >
        <Icon size={24} strokeWidth={1.5} color={filled ? '#fff' : colors.ink} />
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  base: { width: touch, height: touch, alignItems: 'center', justifyContent: 'center' },
  filled: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.ink },
});
