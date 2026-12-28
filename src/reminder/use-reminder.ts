import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { AppState } from 'react-native';

import { getReminder, saveReminder } from '@/storage/settings';

import type { Reminder } from './plan';
import { askPermission, getPermission, refreshReminders, type Permission } from './schedule';

/** The reminder setting, and whether the phone lets it through. Null while loading. */
export function useReminder() {
  const db = useSQLiteContext();
  const [reminder, setReminder] = useState<Reminder | null>(null);
  const [permission, setPermission] = useState<Permission | null>(null);
  const [failed, setFailed] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let current = true;
      const load = () =>
        Promise.all([getReminder(db), getPermission()])
          .then(([saved, allowed]) => {
            if (!current) return;
            setReminder(saved);
            setPermission(allowed);
            setFailed(false);
          })
          .catch((error) => {
            console.error('Could not load the reminder', error);
            if (current) setFailed(true);
          });
      void load();
      // Notifications may have been turned on in Settings while the app was away.
      const listener = AppState.addEventListener('change', (state) => {
        if (state === 'active') void load();
      });
      return () => {
        current = false;
        listener.remove();
      };
    }, [db]),
  );

  async function change(next: Reminder) {
    const before = reminder;
    setReminder(next);
    try {
      await saveReminder(db, next);
    } catch (error) {
      setReminder(before);
      throw error;
    }
    await refreshReminders(db);
  }

  async function ask() {
    setPermission(await askPermission());
    await refreshReminders(db);
  }

  return { reminder, failed, permission, blocked: reminder?.on === true && permission?.allowed === false, change, ask };
}
