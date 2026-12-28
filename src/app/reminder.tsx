import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ScreenTitle } from '@/components/screen-title';
import { Toggle } from '@/components/toggle';
import { timeText } from '@/reminder/plan';
import { useReminder } from '@/reminder/use-reminder';
import { colors, column, pressed, space, type } from '@/theme';

export default function ReminderScreen() {
  const insets = useSafeAreaInsets();
  const { reminder, failed, permission, blocked, change, ask } = useReminder();

  const [problem, setProblem] = useState<string | null>(null);

  function run(work: Promise<void>) {
    setProblem(null);
    work.catch((error) => {
      console.error('Could not change the reminder', error);
      setProblem('That change didn’t work. Try again.');
    });
  }

  async function turn(on: boolean) {
    if (!reminder) return;
    if (on && !permission?.allowed) await ask();
    await change({ ...reminder, on });
  }

  // The date doesn't matter, only the time.
  const time = new Date(2027, 0, 1, 0, reminder?.minutes ?? 0);
  function setTime(_: unknown, date: Date) {
    if (reminder) run(change({ ...reminder, minutes: date.getHours() * 60 + date.getMinutes() }));
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <ScreenTitle>Reminder</ScreenTitle>

      {reminder ? (
        <ScrollView contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + space.md }]}>
          <Toggle label="Remind me each day" value={reminder.on} onChange={(on) => run(turn(on))} />

          {reminder.on ? (
            Platform.OS === 'ios' ? (
              <DateTimePicker
                mode="time"
                display="spinner"
                locale="en-GB" // 24-hour, like every other time in the app
                themeVariant="light"
                value={time}
                onValueChange={setTime}
              />
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityHint="Changes the time"
                onPress={() =>
                  DateTimePickerAndroid.open({ mode: 'time', is24Hour: true, value: time, onValueChange: setTime })
                }
                style={({ pressed: down }) => [styles.row, down && pressed]}
              >
                <Text style={styles.label}>Time</Text>
                <Text style={styles.time}>{timeText(reminder.minutes)}</Text>
              </Pressable>
            )
          ) : null}

          {blocked ? (
            <View accessibilityLiveRegion="polite" style={styles.blocked}>
              <Text style={styles.hint}>Your phone is blocking notifications from Sky Strip.</Text>
              <Button
                label={permission?.canAskAgain ? 'Allow notifications' : 'Open settings'}
                onPress={() => run(permission?.canAskAgain ? ask() : Linking.openSettings())}
              />
            </View>
          ) : (
            <Text style={styles.hint}>
              One notification a day. It won’t come if you’ve already taken that day’s photo.
            </Text>
          )}
          {problem ? (
            <Text accessibilityLiveRegion="polite" style={[styles.label, styles.problem]}>
              {problem}
            </Text>
          ) : null}
        </ScrollView>
      ) : failed ? (
        <Text style={[styles.hint, styles.body]}>The reminder didn’t load. Close this screen and open it again.</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  body: { ...column, paddingHorizontal: space.md },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  label: { ...type.label, flexShrink: 1, color: colors.ink },
  time: { ...type.heading, color: colors.ink },
  hint: { ...type.body, color: colors.inkSoft, paddingTop: space.sm },
  problem: { paddingTop: space.md },
  blocked: { alignItems: 'flex-start', gap: space.md },
});
