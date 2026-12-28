import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Camera, ChevronLeft, ChevronRight, Share, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconLink } from '@/components/icon-link';
import { addMonths, compareMonths, MONTHS, parseKey, weekday, type Month } from '@/dates';
import { clockTime } from '@/storage/day';
import { photoUri } from '@/storage/photos';
import { useYear } from '@/storage/use-year';
import { MonthSheet } from '@/strip/month-sheet';
import { YearStrip } from '@/strip/year-strip';
import { colors, space, touch, type } from '@/theme';
import { useToday } from '@/use-today';

const NONE: never[] = [];

export default function StripScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const today = useToday();
  const thisMonth: Month = parseKey(today);

  // Null follows the calendar: this month, and its newest photo.
  const [chosenMonth, setChosenMonth] = useState<Month | null>(null);
  const [chosenDay, setChosenDay] = useState<string | null>(null);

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
  function showToday() {
    setChosenMonth(null);
    setChosenDay(null);
  }

  return (
    <View style={[styles.screen, { paddingBottom: insets.bottom + space.md }]}>
      <YearStrip
        shown={shown}
        days={days ?? NONE}
        width={width}
        height={insets.top + 72}
        onMonth={(month) => showMonth({ year: shown.year, month })}
        onStep={step}
      />

      <View style={styles.header}>
        <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>
          {MONTHS[shown.month]}
          {shown.year === thisMonth.year ? null : <Text style={styles.year}> {shown.year}</Text>}
        </Text>
        <StepButton label="Previous month" icon={ChevronLeft} enabled={canStep(-1)} onPress={() => step(-1)} />
        <StepButton label="Next month" icon={ChevronRight} enabled={canStep(1)} onPress={() => step(1)} />
        <IconLink href="/export" label="Export" icon={Share} />
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} alwaysBounceVertical={false}>
        <MonthSheet
          shown={shown}
          days={inMonth}
          today={today}
          selected={selected?.day ?? null}
          onSelect={setChosenDay}
          onTakePhoto={() => {
            showToday();
            router.push('/camera');
          }}
        />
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
        <IconLink href="/camera" label="Take today's photo" icon={Camera} filled onPress={showToday} />
      </View>
    </View>
  );
}

function StepButton({
  label,
  icon: Icon,
  enabled,
  onPress,
}: {
  label: string;
  icon: LucideIcon;
  enabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !enabled }}
      disabled={!enabled}
      onPress={onPress}
      style={[styles.step, !enabled && styles.stepOff]}
    >
      <Icon size={24} strokeWidth={1.5} color={colors.ink} />
    </Pressable>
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
  step: { width: touch, height: touch, alignItems: 'center', justifyContent: 'center' },
  stepOff: { opacity: 0.25 },
  scroll: { flex: 1 },
  // Room above for the pencil circle, which reaches outside its photo.
  scrollContent: { paddingTop: space.sm, paddingBottom: space.md },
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
