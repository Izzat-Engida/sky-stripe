import { useRouter } from 'expo-router';
import { X } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';

import { colors, touch } from '@/theme';

export function CloseButton({ label, color = colors.ink }: { label: string; color?: string }) {
  const router = useRouter();
  // A reminder can open the camera directly, with no screen behind it.
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={close} style={styles.button}>
      <X size={24} strokeWidth={1.5} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: touch, height: touch, alignItems: 'center', justifyContent: 'center' },
});
