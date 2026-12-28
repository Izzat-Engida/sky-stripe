import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CloseButton } from '@/components/close-button';
import { colors, space, type } from '@/theme';

export default function ExportScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>
          Prints
        </Text>
        <CloseButton label="Close" />
      </View>
      <View style={styles.body}>
        <Text style={styles.label}>Nothing to print yet</Text>
        <Text style={styles.hint}>Prints appear here once your strip has photos</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: space.md,
    paddingRight: space.xs,
    paddingVertical: space.sm,
  },
  title: { ...type.title, color: colors.ink },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.xs, padding: space.lg },
  label: { ...type.label, color: colors.ink },
  hint: { ...type.body, color: colors.inkSoft, textAlign: 'center' },
});
