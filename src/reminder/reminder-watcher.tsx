import * as Notifications from 'expo-notifications';
import { usePathname, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useEffectEvent } from 'react';
import { AppState } from 'react-native';

import { refreshReminders } from './schedule';

/** Keeps reminders topped up, and opens the camera when one is tapped. */
export function ReminderWatcher() {
  const db = useSQLiteContext();
  const router = useRouter();
  const pathname = usePathname();

  const openCamera = useEffectEvent(() => {
    Notifications.clearLastNotificationResponse();
    if (pathname !== '/camera') router.push('/camera');
  });

  useEffect(() => {
    // Set when tapping a reminder is what started the app.
    if (Notifications.getLastNotificationResponse()) openCamera();
    const listener = Notifications.addNotificationResponseReceivedListener(() => openCamera());
    return () => listener.remove();
  }, []);

  useEffect(() => {
    const refresh = () => {
      void refreshReminders(db);
      // Old reminders shouldn't pile up like a list of missed days.
      Notifications.dismissAllNotificationsAsync().catch((error) => console.warn('Could not clear reminders', error));
    };
    refresh();
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => listener.remove();
  }, [db]);

  return null;
}
