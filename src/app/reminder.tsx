import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CloseButton } from '@/components/close-button';
import { timeText } from '@/reminder/plan';
import { useReminder } from '@/reminder/use-reminder';
import { colors, space, touch, type } from '@/theme';

export default function ReminderScreen() {
  const insets = useSafeAreaInsets();
  const { reminder, permission, blocked, change, ask } = useReminder();

  const run = (work: Promise<void>) =>
    void work.catch((error) => console.error('Could not change the reminder', error));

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
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>
          Reminder
        </Text>
        <CloseButton label="Close" />
      </View>

      {reminder ? (
        <ScrollView contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + space.md }]}>
          <View style={styles.row}>
            <Text style={styles.label}>Remind me each day</Text>
            <Switch
              accessibilityLabel="Remind me each day"
              value={reminder.on}
              onValueChange={(on) => run(turn(on))}
              trackColor={{ false: colors.empty, true: colors.ink }}
              ios_backgroundColor={colors.empty}
              thumbColor="#fff"
            />
          </View>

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
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              >
                <Text style={styles.label}>Time</Text>
                <Text style={styles.time}>{timeText(reminder.minutes)}</Text>
              </Pressable>
            )
          ) : null}

          {blocked ? (
            <View accessibilityLiveRegion="polite" style={styles.blocked}>
              <Text style={styles.hint}>Your phone is blocking notifications from Sky Strip.</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => run(permission?.canAskAgain ? ask() : Linking.openSettings())}
                style={({ pressed }) => [styles.button, pressed && styles.pressed]}
              >
                <Text style={styles.buttonLabel}>
                  {permission?.canAskAgain ? 'Allow notifications' : 'Open settings'}
                </Text>
              </Pressable>
            </View>
          ) : (
            <Text style={styles.hint}>
              One notification a day. It won’t come if you’ve already taken that day’s photo.
            </Text>
          )}
        </ScrollView>
      ) : null}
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
  body: { paddingHorizontal: space.md },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  label: { ...type.label, flexShrink: 1, color: colors.ink },
  time: { ...type.heading, color: colors.ink },
  hint: { ...type.body, color: colors.inkSoft, paddingTop: space.sm },
  blocked: { alignItems: 'flex-start', gap: space.md },
  button: {
    minHeight: touch,
    paddingHorizontal: space.lg,
    justifyContent: 'center',
    borderRadius: 4,
    backgroundColor: colors.ink,
  },
  buttonLabel: { ...type.label, color: '#fff' },
  pressed: { opacity: 0.6 },
});
