import { InstrumentSans_400Regular } from '@expo-google-fonts/instrument-sans/400Regular';
import { InstrumentSans_500Medium } from '@expo-google-fonts/instrument-sans/500Medium';
import { Newsreader_400Regular } from '@expo-google-fonts/newsreader/400Regular';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

import { ProblemScreen } from '@/components/problem-screen';
import { ReminderWatcher } from '@/reminder/reminder-watcher';
import { SqueezeProvider } from '@/squeeze/squeeze';
import { migrate } from '@/storage/days';
import { colors } from '@/theme';

SplashScreen.preventAutoHideAsync();

export { ProblemScreen as ErrorBoundary };

export default function Layout() {
  const reduced = useReducedMotion();
  const [loaded, error] = useFonts({
    InstrumentSans_400Regular,
    InstrumentSans_500Medium,
    Newsreader_400Regular,
  });
  // If a font fails, carry on with the system font.
  const ready = loaded || error !== null;

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  if (!ready) return null;

  return (
    <SQLiteProvider databaseName="sky-strip.db" onInit={migrate}>
      <StatusBar style="dark" />
      <SqueezeProvider>
        <Stack
          screenOptions={{
            headerShown: false,
            animation: reduced ? 'fade' : 'default',
            contentStyle: { backgroundColor: colors.paper },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen
            name="camera"
            // Not a modal: iOS would draw it above the squeeze.
            options={{
              animation: reduced ? 'fade' : 'slide_from_bottom',
              contentStyle: { backgroundColor: colors.darkroom },
            }}
          />
          <Stack.Screen
            name="day/[day]"
            options={{ animation: 'fade', contentStyle: { backgroundColor: colors.darkroom } }}
          />
          <Stack.Screen name="backup" />
          <Stack.Screen name="export" />
          <Stack.Screen name="import" />
          <Stack.Screen name="reminder" />
        </Stack>
        <ReminderWatcher />
      </SqueezeProvider>
    </SQLiteProvider>
  );
}
