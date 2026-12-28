import { useRouter } from 'expo-router';
import { X } from 'lucide-react-native';

import { IconButton } from './icon-button';

export function CloseButton({ label, color }: { label: string; color?: string }) {
  const router = useRouter();
  // A reminder can open the camera directly, with no screen behind it.
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return <IconButton label={label} icon={X} color={color} onPress={close} />;
}
