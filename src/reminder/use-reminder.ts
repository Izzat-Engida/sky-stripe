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

  useFocusEffect(
    useCallback(() => {
      let current = true;
      const load = () =>
        Promise.all([getReminder(db), getPermission()])
          .then(([saved, allowed]) => {
            if (!current) return;
            setReminder(saved);
            setPermission(allowed);
          })
          .catch((error) => console.error('Could not load the reminder', error));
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
    setReminder(next);
    await saveReminder(db, next);
    await refreshReminders(db);
  }

  async function ask() {
    setPermission(await askPermission());
    await refreshReminders(db);
  }

  return { reminder, permission, blocked: reminder?.on === true && permission?.allowed === false, change, ask };
}
