import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function requestReminderPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted || current.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL) return true;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted || requested.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
}

export async function scheduleRestComplete(seconds: number): Promise<void> {
  if (Platform.OS === 'web' || !(await requestReminderPermission())) return;
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Rest complete', body: 'Your next set is ready.', data: { url: '/workouts' } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: Math.max(1, Math.round(seconds)) },
  });
}

export async function scheduleDailyReminder(hour: number, minute: number, title: string, body: string): Promise<string | null> {
  if (Platform.OS === 'web' || !(await requestReminderPermission())) return null;
  return Notifications.scheduleNotificationAsync({
    content: { title, body, data: { url: '/(tabs)/fuel' } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute },
  });
}

export async function cancelReminder(identifier: string | null): Promise<void> {
  if (Platform.OS === 'web' || !identifier) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(identifier);
  } catch {
    // A stale native identifier is safe to ignore; the replacement schedule still proceeds.
  }
}
