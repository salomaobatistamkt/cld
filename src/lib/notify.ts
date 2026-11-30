import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { reminderTime } from './stats';
import type { Slot } from './types';

let configured = false;

async function ensure(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if (!configured) {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('tatame', {
        name: 'Tatame',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 300, 200, 300],
      });
    }
    configured = true;
  }
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  const req = await Notifications.requestPermissionsAsync();
  return req.granted;
}

/** Notificação única daqui a `seconds` (fim do round com o app em segundo plano). */
export async function notifyIn(seconds: number, title: string, body: string): Promise<string | null> {
  if (!(await ensure())) return null;
  return Notifications.scheduleNotificationAsync({
    content: { title, body, sound: true },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: Math.max(1, Math.round(seconds)),
      channelId: 'tatame',
    },
  });
}

export async function cancel(id: string | null): Promise<void> {
  if (!id || Platform.OS === 'web') return;
  await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
}

/** Reagenda todos os lembretes semanais dos horários fixos. Devolve quantos foram agendados. */
export async function syncReminders(schedule: Slot[]): Promise<number> {
  if (Platform.OS === 'web') return 0;
  const active = schedule.filter((s) => s.reminder);
  if (!active.length) {
    await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
    return 0;
  }
  if (!(await ensure())) return 0;
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const slot of active) {
    const t = reminderTime(slot);
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `Treino às ${slot.time}`,
        body: `${slot.label || 'Treino'} daqui a ${slot.reminderMin} min. Separe o kimono!`,
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        // expo: 1 = domingo
        weekday: t.weekday + 1,
        hour: t.hour,
        minute: t.minute,
        channelId: 'tatame',
      },
    });
  }
  return active.length;
}
