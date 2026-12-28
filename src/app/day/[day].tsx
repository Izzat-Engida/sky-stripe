import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, StyleSheet, Text, View, type LayoutRectangle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CloseButton } from '@/components/close-button';
import { IconButton } from '@/components/icon-button';
import { StripeView } from '@/components/stripe-view';
import { MONTHS, parseKey, weekday } from '@/dates';
import { refreshReminders } from '@/reminder/schedule';
import { clockTime, type Day } from '@/storage/day';
import { deleteDay } from '@/storage/days';
import { photos, photoUri } from '@/storage/photos';
import { useYear } from '@/storage/use-year';
import { colors, headingScale, space, type } from '@/theme';

const STRIPE = 28;
const GAP = 2;

/** One day's photo beside the stripe it became. */
export default function DayScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const db = useSQLiteContext();
  const { day: key } = useLocalSearchParams<{ day: string }>();
  const { year, month, date } = parseKey(key);
  const { days } = useYear(year);
  const [room, setRoom] = useState<LayoutRectangle | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const place = days?.findIndex((each) => each.day === key) ?? -1;
  const day = days?.[place];
  const earlier = days?.[place - 1];
  const later = days?.[place + 1];

  // As large as fits, at the photo's own 3:4 shape.
  const photoWidth = room ? Math.min(room.width - STRIPE - GAP, room.height * 0.75) : 0;

  function show(next: Day | undefined) {
    if (!next) return;
    setProblem(null);
    router.setParams({ day: next.day });
  }

  function askToDelete(shown: Day) {
    Alert.alert('Delete this photo?', 'Its stripe leaves your strip too. You can’t undo this.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void remove(shown) },
    ]);
  }

  async function remove(shown: Day) {
    try {
      await deleteDay(db, photos, shown);
      // If it was today's, the reminder is needed again.
      void refreshReminders(db);
      if (router.canGoBack()) router.back();
      else router.replace('/');
    } catch (error) {
      console.error('Could not delete the photo', error);
      setProblem('The photo wasn’t deleted. Try again.');
    }
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom + space.sm }]}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Text accessibilityRole="header" maxFontSizeMultiplier={headingScale} style={styles.heading}>
          {MONTHS[month]} {date}
        </Text>
        <CloseButton label="Close photo" color={colors.light} />
      </View>
      {day ? (
        <>
          <View style={styles.room} onLayout={(event) => setRoom(event.nativeEvent.layout)}>
            <View style={[styles.picture, { height: photoWidth / 0.75 }]}>
              <Image
                source={photoUri(day.photo)}
                style={{ width: photoWidth }}
                accessibilityLabel={`The sky on ${date} ${MONTHS[month]}`}
              />
              <StripeView stripe={day.stripe} style={styles.stripe} />
            </View>
          </View>
          <View style={styles.footer}>
            <Text accessibilityLiveRegion="polite" style={styles.detail}>
              {problem ?? `${weekday(key)}, ${clockTime(day)}`}
            </Text>
            <IconButton label="Delete photo" icon={Trash2} color={colors.light} onPress={() => askToDelete(day)} />
            <IconButton
              label="Previous photo"
              icon={ChevronLeft}
              color={colors.light}
              disabled={!earlier}
              onPress={() => show(earlier)}
            />
            <IconButton
              label="Next photo"
              icon={ChevronRight}
              color={colors.light}
              disabled={!later}
              onPress={() => show(later)}
            />
          </View>
        </>
      ) : days ? (
        <Text style={[styles.detail, styles.missing]}>There’s no photo for this day</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.darkroom },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 64,
    paddingLeft: space.md,
    paddingRight: space.xs,
  },
  heading: { ...type.heading, color: colors.light },
  room: { flex: 1, justifyContent: 'center' },
  picture: { flexDirection: 'row', justifyContent: 'center', gap: GAP },
  stripe: { width: STRIPE },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 64,
    paddingLeft: space.md,
    paddingRight: space.xs,
  },
  detail: { ...type.body, flex: 1, color: colors.lightSoft },
  missing: { padding: space.md },
});
