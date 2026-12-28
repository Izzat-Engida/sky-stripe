import { File, Paths } from 'expo-file-system';
import { Image } from 'expo-image';
import { launchImageLibraryAsync } from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Check } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GuideFrame } from '@/camera/guide-frame';
import { processPhoto } from '@/camera/process-photo';
import { CloseButton } from '@/components/close-button';
import { MONTHS, parseKey } from '@/dates';
import { firstChoice, takenAt, toggle, type Pick } from '@/import/choose';
import { refreshReminders } from '@/reminder/schedule';
import { getDay, recordDay } from '@/storage/days';
import { photos } from '@/storage/photos';
import { colors, space, touch, type } from '@/theme';

/** Each picked photo is copied at full size first, so a whole year at once could fill the phone. */
const LIMIT = 50;

/** The same shape as the camera view, so the guide box sits in the same place. */
const VIEW = { width: 3, height: 4 };

const count = (n: number, thing: string) => `${n} ${thing}${n === 1 ? '' : 's'}`;

function dateText(day: string) {
  const { year, month, date } = parseKey(day);
  return `${date} ${MONTHS[month].slice(0, 3)} ${year}`;
}

/** Deletes a temporary copy. Never touches anything outside the app's cache. */
function discard(uri: string) {
  if (!uri.startsWith(Paths.cache.uri)) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch (error) {
    // The phone clears its cache by itself when it needs the space.
    console.warn('Could not delete a temporary photo', error);
  }
}

export default function ImportScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const db = useSQLiteContext();
  const [picks, setPicks] = useState<Pick[] | null>(null);
  const [chosen, setChosen] = useState<string[]>([]);
  const [undated, setUndated] = useState(0);
  const [opening, setOpening] = useState(false);
  const [adding, setAdding] = useState<number | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  // Closing the screen stops after the photo in progress, then clears the copies.
  const copies = useRef<string[]>([]);
  const open = useRef(true);
  const working = useRef(false);
  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
      if (!working.current) copies.current.forEach(discard);
    };
  }, []);

  async function choose() {
    setOpening(true);
    setProblem(null);
    try {
      const result = await launchImageLibraryAsync({
        mediaTypes: 'images',
        allowsMultipleSelection: true,
        selectionLimit: LIMIT,
        exif: true,
      });
      if (!result.canceled) {
        copies.current.forEach(discard);
        copies.current = result.assets.map(({ uri }) => uri);

        const now = new Date();
        const dated = result.assets.flatMap(({ uri, exif }) => {
          const moment = takenAt(exif, now);
          return moment ? [{ uri, ...moment }] : [];
        });
        const found = await Promise.all(
          dated.map(async (photo) => ({ ...photo, filled: (await getDay(db, photo.day)) !== null })),
        );
        found.sort((a, b) => a.takenAt - b.takenAt);
        setPicks(found);
        setChosen(firstChoice(found));
        setUndated(result.assets.length - found.length);
      }
    } catch (error) {
      console.error('Could not open the gallery', error);
      setProblem('Those photos didn’t open. Try again.');
    }
    setOpening(false);
  }

  async function add(selected: Pick[]) {
    working.current = true;
    setProblem(null);
    const added: string[] = [];
    // One at a time: full-size photos take a lot of memory.
    for (const [i, { uri, day, takenAt: time, utcOffset }] of selected.entries()) {
      if (!open.current) break;
      setAdding(i + 1);
      try {
        const photo = await processPhoto(uri, VIEW);
        await recordDay(db, photos, { photoUri: photo.uri, stripe: photo.stripe, day, takenAt: time, utcOffset });
        discard(photo.uri);
        added.push(uri);
      } catch (error) {
        console.error('Could not add a photo', error);
      }
    }
    working.current = false;
    if (added.length > 0) void refreshReminders(db);

    if (!open.current) {
      copies.current.forEach(discard);
      return;
    }
    if (added.length === selected.length) {
      // Show the newest one in its month.
      router.dismissTo({ pathname: '/', params: { added: selected[selected.length - 1].day } });
      return;
    }
    const failed = selected.length - added.length;
    const days = new Set(selected.filter(({ uri }) => added.includes(uri)).map(({ day }) => day));
    setPicks((all) =>
      (all ?? [])
        .filter(({ uri }) => !added.includes(uri))
        .map((pick) => ({ ...pick, filled: pick.filled || days.has(pick.day) })),
    );
    setChosen((all) => all.filter((uri) => !added.includes(uri)));
    setAdding(null);
    setProblem(
      `${count(added.length, 'day')} added. ${count(failed, 'photo')} didn’t work. Check that your phone has free space, then try again.`,
    );
  }

  const selected = (picks ?? []).filter(({ uri }) => chosen.includes(uri));
  const busy = opening || adding !== null;

  return (
    <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom + space.md }]}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>
          Add photos
        </Text>
        <CloseButton label="Close" />
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.body}>
        {problem ? (
          <Text accessibilityLiveRegion="polite" style={styles.label}>
            {problem}
          </Text>
        ) : null}
        {picks === null ? (
          <Text style={styles.hint}>
            Choose sky photos you’ve already taken, up to {LIMIT} at a time. Each one fills in the day it was taken.
          </Text>
        ) : (
          <>
            {undated > 0 ? (
              <Text style={styles.hint}>
                {undated === 1
                  ? '1 photo doesn’t say when it was taken, so it can’t be added.'
                  : `${undated} photos don’t say when they were taken, so they can’t be added.`}
              </Text>
            ) : null}
            {picks.length > 0 ? (
              <Text style={styles.hint}>
                Colors come from inside the box. Tap a photo to leave it out or put it back.
              </Text>
            ) : null}
            <View style={styles.grid}>
              {picks.map((pick) => {
                const on = chosen.includes(pick.uri);
                const note = pick.filled
                  ? on
                    ? 'Replaces photo'
                    : 'Has a photo'
                  : !on && selected.some(({ day }) => day === pick.day)
                    ? 'Same day'
                    : null;
                return (
                  <Pressable
                    key={pick.uri}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on, disabled: busy }}
                    accessibilityLabel={[dateText(pick.day), note].filter(Boolean).join(', ')}
                    disabled={busy}
                    onPress={() => setChosen(toggle(picks, chosen, pick.uri))}
                    style={styles.pick}
                  >
                    <View style={!on && styles.out}>
                      <Image source={pick.uri} recyclingKey={pick.uri} style={styles.photo} />
                      <GuideFrame />
                    </View>
                    {on ? (
                      <View style={styles.check}>
                        <Check size={16} strokeWidth={2} color="#fff" />
                      </View>
                    ) : null}
                    <Text style={styles.date}>{dateText(pick.day)}</Text>
                    {note ? <Text style={styles.note}>{note}</Text> : null}
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>

      <View style={styles.footer}>
        {picks !== null ? (
          <Pressable accessibilityRole="button" disabled={busy} onPress={choose} style={styles.again}>
            <Text style={[styles.label, busy && styles.out]}>Choose again</Text>
          </Pressable>
        ) : null}
        {picks === null || picks.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            disabled={busy || (picks !== null && selected.length === 0)}
            onPress={() => (picks === null ? choose() : add(selected))}
            style={({ pressed }) => [
              styles.button,
              (pressed || opening || (picks !== null && selected.length === 0)) && styles.dim,
            ]}
          >
            {busy ? <ActivityIndicator color="#fff" /> : null}
            <Text accessibilityLiveRegion="polite" style={styles.buttonLabel}>
              {adding !== null
                ? `Adding ${adding} of ${selected.length}`
                : opening
                  ? 'Opening photos'
                  : picks === null
                    ? 'Choose photos'
                    : `Add ${count(selected.length, 'day')}`}
            </Text>
          </Pressable>
        ) : null}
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
  scroll: { flex: 1 },
  body: { paddingHorizontal: space.md, paddingBottom: space.md, gap: space.sm },
  label: { ...type.label, color: colors.ink },
  hint: { ...type.body, color: colors.inkSoft },

  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -space.xs, paddingTop: space.xs },
  pick: { width: '33.333%', paddingHorizontal: space.xs, paddingBottom: space.md },
  photo: { width: '100%', aspectRatio: 3 / 4, backgroundColor: colors.empty },
  out: { opacity: 0.35 },
  check: {
    position: 'absolute',
    top: 0,
    right: space.xs,
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ink,
  },
  date: { ...type.body, fontSize: 13, lineHeight: 18, paddingTop: space.xs, color: colors.ink },
  note: { ...type.body, fontSize: 13, lineHeight: 18, color: colors.inkSoft },

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
    paddingTop: space.sm,
    paddingHorizontal: space.md,
  },
  again: { minHeight: touch, justifyContent: 'center' },
  button: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: 56,
    maxWidth: 240,
    paddingHorizontal: space.lg,
    borderRadius: 4,
    backgroundColor: colors.ink,
  },
  buttonLabel: { ...type.label, color: '#fff', fontVariant: ['tabular-nums'] },
  dim: { opacity: 0.4 },
});
