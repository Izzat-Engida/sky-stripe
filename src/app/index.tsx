import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Archive, Bell, Camera, ChevronLeft, ChevronRight, ImagePlus, Share } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/icon-button';
import { addMonths, compareMonths, MONTHS, parseKey, weekday, type Month } from '@/dates';
import { timeText } from '@/reminder/plan';
import { useReminder } from '@/reminder/use-reminder';
import { clockTime } from '@/storage/day';
import { photoUri } from '@/storage/photos';
import { useYear } from '@/storage/use-year';
import { MonthSheet } from '@/strip/month-sheet';
import { YEAR_HEIGHT, YearStrip } from '@/strip/year-strip';
import { colors, space, touch, type } from '@/theme';
import { useToday } from '@/use-today';

const NONE: never[] = [];

export default function StripScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const today = useToday();
  const { reminder, blocked } = useReminder();
  const thisMonth: Month = parseKey(today);

  // Null follows the calendar: this month, and its newest photo.
  const [chosenMonth, setChosenMonth] = useState<Month | null>(null);
  const [chosenDay, setChosenDay] = useState<string | null>(null);

  // After adding photos from the gallery, go to the newest one.
  const { added } = useLocalSearchParams<{ added?: string }>();
  const [shownAdded, setShownAdded] = useState<string>();
  if (added !== shownAdded) {
    setShownAdded(added);
    if (added) {
      setChosenMonth(parseKey(added));
      setChosenDay(added);
    }
  }

  const shown = chosenMonth ?? thisMonth;
  const { days, firstDay } = useYear(shown.year);
  const inMonth = (days ?? NONE).filter(({ day }) => parseKey(day).month === shown.month);
  const selected = inMonth.find(({ day }) => day === chosenDay) ?? inMonth.at(-1);

  const firstMonth: Month = firstDay ? parseKey(firstDay) : thisMonth;
  const canStep = (step: 1 | -1) =>
    step === 1 ? compareMonths(shown, thisMonth) < 0 : compareMonths(shown, firstMonth) > 0;

  function showMonth(month: Month) {
    const capped = compareMonths(month, thisMonth) > 0 ? thisMonth : month;
    if (compareMonths(capped, shown) !== 0) setChosenMonth(capped);
  }
  const step = (by: 1 | -1) => {
    if (canStep(by)) showMonth(addMonths(shown, by));
  };
  function openCamera() {
    // Come back to today's photo afterwards.
    setChosenMonth(null);
    setChosenDay(null);
    router.push('/camera');
  }

  return (
    <View style={[styles.screen, { paddingBottom: insets.bottom + space.md }]}>
      <YearStrip
        shown={shown}
        days={days ?? NONE}
        width={width}
        height={insets.top + YEAR_HEIGHT}
        onMonth={(month) => showMonth({ year: shown.year, month })}
        onStep={step}
      />

      <View style={styles.header}>
        <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>
          {MONTHS[shown.month]}
          {shown.year === thisMonth.year ? null : <Text style={styles.year}> {shown.year}</Text>}
        </Text>
        <IconButton label="Previous month" icon={ChevronLeft} disabled={!canStep(-1)} onPress={() => step(-1)} />
        <IconButton label="Next month" icon={ChevronRight} disabled={!canStep(1)} onPress={() => step(1)} />
        <IconButton label="Export" icon={Share} onPress={() => router.push('/export')} />
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} alwaysBounceVertical={false}>
        <MonthSheet
          shown={shown}
          days={inMonth}
          today={today}
          selected={selected?.day ?? null}
          onSelect={setChosenDay}
          onTakePhoto={openCamera}
        />
        {reminder ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/reminder')}
            style={({ pressed }) => [styles.link, pressed && styles.pressed]}
          >
            <Bell size={18} strokeWidth={1.5} color={colors.inkSoft} />
            <Text style={styles.hint}>
              {blocked
                ? 'Reminder is blocked by your phone'
                : reminder.on
                  ? `Reminder at ${timeText(reminder.minutes)}`
                  : 'Remind me each day'}
            </Text>
          </Pressable>
        ) : null}
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/import')}
          style={({ pressed }) => [styles.link, pressed && styles.pressed]}
        >
          <ImagePlus size={18} strokeWidth={1.5} color={colors.inkSoft} />
          <Text style={styles.hint}>Add photos from your gallery</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/backup')}
          style={({ pressed }) => [styles.link, pressed && styles.pressed]}
        >
          <Archive size={18} strokeWidth={1.5} color={colors.inkSoft} />
          <Text style={styles.hint}>Back up or restore your strip</Text>
        </Pressable>
      </ScrollView>

      <View style={styles.footer}>
        {selected ? (
          <Pressable
            accessibilityRole="button"
            accessibilityHint="Opens the photo"
            onPress={() => router.push({ pathname: '/day/[day]', params: { day: selected.day } })}
            style={styles.chosen}
          >
            <Image source={photoUri(selected.photo)} style={styles.thumb} />
            <View style={styles.chosenText}>
              <Text style={styles.label}>
                {weekday(selected.day)} {parseKey(selected.day).date}
              </Text>
              <Text style={styles.hint}>Taken at {clockTime(selected)}</Text>
            </View>
          </Pressable>
        ) : (
          <View style={styles.chosenText}>
            {days === null ? null : (
              <>
                <Text style={styles.label}>{firstDay ? 'No photos this month' : 'No photos yet'}</Text>
                {firstDay ? null : <Text style={styles.hint}>Your first sky starts the strip</Text>}
              </>
            )}
          </View>
        )}
        <IconButton label="Take today’s photo" icon={Camera} filled onPress={openCamera} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: space.md,
    paddingRight: space.xs,
    paddingVertical: space.sm,
  },
  title: { ...type.title, flex: 1, color: colors.ink },
  year: { ...type.body, letterSpacing: 0, color: colors.inkSoft },
  scroll: { flex: 1 },
  // Room above for the pencil circle, which reaches outside its photo.
  scrollContent: { paddingTop: space.sm, paddingBottom: space.md },
  link: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: touch,
    paddingHorizontal: space.md,
  },
  pressed: { opacity: 0.6 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingTop: space.sm,
    paddingHorizontal: space.md,
  },
  chosen: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 },
  chosenText: { flex: 1 },
  thumb: { width: 57, height: 76, backgroundColor: colors.empty },
  label: { ...type.label, color: colors.ink },
  hint: { ...type.body, color: colors.inkSoft },
});
