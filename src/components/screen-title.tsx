import { StyleSheet, Text, View } from 'react-native';

import { colors, column, headingScale, space, type } from '@/theme';

import { CloseButton } from './close-button';

/** The top of every screen that opens from the strip. */
export function ScreenTitle({ children }: { children: string }) {
  return (
    <View style={styles.header}>
      <Text accessibilityRole="header" maxFontSizeMultiplier={headingScale} style={styles.title}>
        {children}
      </Text>
      <CloseButton label="Close" />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    ...column,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: space.md,
    paddingRight: space.xs,
    paddingVertical: space.sm,
  },
  title: { ...type.title, flexShrink: 1, color: colors.ink },
});
