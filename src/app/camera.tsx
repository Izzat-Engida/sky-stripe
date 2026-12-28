import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CloseButton } from '@/components/close-button';
import { colors, space, type } from '@/theme';

export default function CameraScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.heading}>
          Today
        </Text>
        <CloseButton label="Close camera" color={colors.light} />
      </View>
      <View style={styles.body}>
        <Text style={styles.message}>The camera isn’t ready yet</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.darkroom },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: space.md,
    paddingRight: space.xs,
    paddingVertical: space.sm,
  },
  heading: { ...type.heading, color: colors.light },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  message: { ...type.body, color: colors.lightSoft },
});
