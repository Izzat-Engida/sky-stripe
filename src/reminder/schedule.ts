import * as Notifications from 'expo-notifications';
import { AndroidImportance, IosAuthorizationStatus } from 'expo-notifications';

import { dayKey } from '@/dates';
import { getDay, type Database } from '@/storage/days';
import { getReminder } from '@/storage/settings';

import { changes, reminderTimes } from './plan';

const CHANNEL = 'reminder';

export type Permission = { allowed: boolean; canAskAgain: boolean };

// Also show the reminder when Sky Strip happens to be open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const toPermission = (status: Notifications.NotificationPermissionsStatus): Permission => ({
  allowed: status.granted || status.ios?.status === IosAuthorizationStatus.PROVISIONAL,
  canAskAgain: status.canAskAgain,
});

export const getPermission = async () => toPermission(await Notifications.getPermissionsAsync());

/** Android only shows its question once a channel exists. */
export async function askPermission(): Promise<Permission> {
  await createChannel();
  return toPermission(
    await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } }),
  );
}

const createChannel = () =>
  Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Daily reminder',
    importance: AndroidImportance.DEFAULT,
  });

/** Makes the waiting reminders match the setting and today's photo. */
async function sync(db: Database) {
  const now = new Date();
  const [reminder, { allowed }, today, scheduled] = await Promise.all([
    getReminder(db),
    getPermission(),
    getDay(db, dayKey(now)),
    Notifications.getAllScheduledNotificationsAsync(),
  ]);
  const wanted = reminder.on && allowed ? reminderTimes(now, reminder.minutes, today !== null) : [];
  const { add, cancel } = changes(
    wanted,
    scheduled.map(({ identifier }) => identifier),
  );

  await Promise.all(cancel.map((id) => Notifications.cancelScheduledNotificationAsync(id)));
  if (add.length > 0) await createChannel();
  // Soonest first, so a failure part way still leaves the next ones in place.
  for (const { id, date } of add) {
    await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: { title: 'Today’s sky', body: 'Take a photo for your strip' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL },
    });
  }
}

let last: Promise<void> = Promise.resolve();
let queued = false;

/** Updates the waiting reminders. Runs one at a time; calls made meanwhile share the next run. */
export function refreshReminders(db: Database): Promise<void> {
  if (!queued) {
    queued = true;
    last = last
      .then(() => {
        queued = false;
        return sync(db);
      })
      .catch((error) => console.error('Could not update the reminders', error));
  }
  return last;
}
