import type { ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, column, headingScale, space, type } from '@/theme';

import { Button } from './button';

/** Shown in place of the app when something it can't do without fails. */
export function ProblemScreen({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    console.error('The app stopped', error);
    SplashScreen.hide();
  }, [error]);

  return (
    <View style={styles.screen}>
      <View style={styles.body}>
        <Text accessibilityRole="header" maxFontSizeMultiplier={headingScale} style={styles.heading}>
          Your strip didn’t open
        </Text>
        <Text style={styles.hint}>
          Nothing was deleted. Try again, and if that doesn’t help, close the app and open it again.
        </Text>
        <Button label="Try again" onPress={() => void retry()} style={styles.button} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', backgroundColor: colors.paper },
  body: { ...column, padding: space.md, gap: space.sm },
  heading: { ...type.heading, color: colors.ink },
  hint: { ...type.body, color: colors.inkSoft },
  button: { marginTop: space.md },
});
