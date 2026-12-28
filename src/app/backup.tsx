import { File } from 'expo-file-system';
import { useFocusEffect, useRouter } from 'expo-router';
import { shareAsync } from 'expo-sharing';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  backupSize,
  clearBackups,
  makeBackup,
  NoSpaceError,
  openBackup,
  restoreDays,
  type OpenBackup,
} from '@/backup/backup';
import { NewerBackupError, type SavedDay } from '@/backup/format';
import { Button } from '@/components/button';
import { CloseButton } from '@/components/close-button';
import { dateText, dayKey } from '@/dates';
import { refreshReminders } from '@/reminder/schedule';
import type { Day } from '@/storage/day';
import { getAllDays } from '@/storage/days';
import { getLastBackup, saveLastBackup } from '@/storage/settings';
import { count } from '@/text';
import { colors, space, type } from '@/theme';

const megabytes = (bytes: number) => `${Math.max(1, Math.round(bytes / 1_000_000))} MB`;

const spaceProblem = ({ needed }: NoSpaceError) => `Your phone needs about ${megabytes(needed)} of free space for this.`;

type Work = { kind: 'saving' | 'opening' | 'restoring'; done: number; total: number };

export default function BackupScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const db = useSQLiteContext();
  const [here, setHere] = useState<{ days: Day[]; size: number; last: string | null } | null>(null);
  const [found, setFound] = useState<(OpenBackup & { missing: SavedDay[] }) | null>(null);
  const [work, setWork] = useState<Work | null>(null);
  const [backupProblem, setBackupProblem] = useState<string | null>(null);
  const [restoreProblem, setRestoreProblem] = useState<string | null>(null);

  // Closing the screen stops the work after the photo in progress.
  const open = useRef(true);
  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
    };
  }, []);

  const load = useCallback(async () => {
    const [days, last] = await Promise.all([getAllDays(db), getLastBackup(db)]);
    setHere({ days, last, size: backupSize(days) });
    return days;
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      load().catch((error) => console.error('Could not load the days', error));
    }, [load]),
  );

  const progress = (kind: Work['kind'], total: number) => (done: number) => {
    if (open.current) setWork({ kind, done: done + 1, total });
    return open.current;
  };

  async function backUp() {
    setBackupProblem(null);
    try {
      const days = await load();
      setWork({ kind: 'saving', done: 0, total: days.length });
      const file = await makeBackup(days, progress('saving', days.length));
      if (!file || !open.current) {
        clearBackups();
        return;
      }
      await shareAsync(file.uri, { mimeType: 'application/zip', UTI: 'public.zip-archive', dialogTitle: 'Save your backup' });
      // The phone doesn't say whether it was saved, only that the menu was shown.
      await saveLastBackup(db, dayKey(new Date()));
      await load();
    } catch (error) {
      console.error('Could not make a backup', error);
      setBackupProblem(error instanceof NoSpaceError ? spaceProblem(error) : 'The backup didn’t work. Try again.');
    }
    setWork(null);
  }

  async function chooseBackup() {
    setRestoreProblem(null);
    setFound(null);
    try {
      const picked = await File.pickFileAsync();
      if (!picked.canceled) {
        setWork({ kind: 'opening', done: 0, total: 0 });
        const backup = await openBackup(picked.result);
        const have = new Set((await load()).map(({ day }) => day));
        setFound({ ...backup, missing: backup.days.filter(({ day }) => !have.has(day)) });
      }
    } catch (error) {
      console.error('Could not open the backup', error);
      setRestoreProblem(
        error instanceof NoSpaceError
          ? spaceProblem(error)
          : error instanceof NewerBackupError
            ? 'This backup is from a newer version of Sky Strip. Update the app, then try again.'
            : 'That file isn’t a complete Sky Strip backup. Choose the .zip file as it was saved, without unpacking it.',
      );
    }
    setWork(null);
  }

  async function restore(backup: OpenBackup, missing: SavedDay[]) {
    setRestoreProblem(null);
    try {
      const added = await restoreDays(db, backup, missing, progress('restoring', missing.length));
      if (added.length > 0) void refreshReminders(db);
      if (!open.current) return;
      if (added.length === missing.length) {
        clearBackups();
        router.dismissTo({ pathname: '/', params: { added: added[added.length - 1] } });
        return;
      }
      setFound({ ...backup, missing: missing.filter(({ day }) => !added.includes(day)) });
      setRestoreProblem(
        `${count(added.length, 'day')} added. ${count(missing.length - added.length, 'day')} didn’t work. Try again, or use another copy of the backup.`,
      );
      await load();
    } catch (error) {
      console.error('Could not restore the backup', error);
      setRestoreProblem(error instanceof NoSpaceError ? spaceProblem(error) : 'Restoring didn’t work. Try again.');
    }
    setWork(null);
  }

  const days = here?.days ?? [];
  const already = found ? found.days.length - found.missing.length : 0;

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>
          Backup
        </Text>
        <CloseButton label="Close" />
      </View>

      <ScrollView contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + space.lg }]}>
        <View style={styles.part}>
          <Text style={styles.hint}>
            Your strip is only on this phone. A backup is one file with every photo, color, date and time. Keep it
            somewhere else, like a cloud drive or a computer.
          </Text>
          {here ? (
            <Text style={styles.label}>
              {days.length > 0 ? `${count(days.length, 'day')}, about ${megabytes(here.size)}` : 'No photos to back up yet'}
            </Text>
          ) : null}
          {here?.last ? <Text style={styles.hint}>Last made on {dateText(here.last)}</Text> : null}
          <Button
            label={work?.kind === 'saving' ? `Packing ${work.done} of ${work.total}` : 'Make a backup'}
            busy={work?.kind === 'saving'}
            disabled={days.length === 0 || (work !== null && work.kind !== 'saving')}
            onPress={backUp}
          />
          {backupProblem ? (
            <Text accessibilityLiveRegion="polite" style={styles.label}>
              {backupProblem}
            </Text>
          ) : null}
        </View>

        <View style={styles.part}>
          <Text accessibilityRole="header" style={styles.heading}>
            Restore
          </Text>
          {found ? (
            <>
              <Text style={styles.label}>
                {found.days.length === 0
                  ? 'This backup is empty'
                  : found.days.length === 1
                    ? `1 day, ${dateText(found.days[0].day)}`
                    : `${found.days.length} days, ${dateText(found.days[0].day)} to ${dateText(found.days[found.days.length - 1].day)}`}
              </Text>
              {already > 0 ? (
                <Text style={styles.hint}>
                  {found.missing.length === 0
                    ? 'This phone already has all of them.'
                    : already === 1
                      ? 'This phone already has 1 of them. It stays as it is.'
                      : `This phone already has ${already} of them. Those stay as they are.`}
                </Text>
              ) : null}
            </>
          ) : (
            <Text style={styles.hint}>Bring back days from a backup file. Days already on this phone stay as they are.</Text>
          )}
          {restoreProblem ? (
            <Text accessibilityLiveRegion="polite" style={styles.label}>
              {restoreProblem}
            </Text>
          ) : null}
          {found && found.missing.length > 0 ? (
            <Button
              label={
                work?.kind === 'restoring'
                  ? `Adding ${work.done} of ${work.total}`
                  : `Add ${count(found.missing.length, 'day')}`
              }
              busy={work?.kind === 'restoring'}
              disabled={work !== null && work.kind !== 'restoring'}
              onPress={() => restore(found, found.missing)}
            />
          ) : null}
          <Button
            quiet
            label={work?.kind === 'opening' ? 'Opening the backup' : found ? 'Choose another backup' : 'Choose a backup'}
            busy={work?.kind === 'opening'}
            disabled={work !== null && work.kind !== 'opening'}
            onPress={chooseBackup}
          />
        </View>
      </ScrollView>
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
  body: { paddingHorizontal: space.md, gap: 40 },
  part: { gap: 12 },
  heading: { ...type.heading, color: colors.ink },
  label: { ...type.label, color: colors.ink },
  hint: { ...type.body, color: colors.inkSoft },
});
