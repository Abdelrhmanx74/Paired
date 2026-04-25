/**
 * Push-notification service using Expo Notifications.
 *
 * Handles permission requests, Expo push token retrieval, and
 * subscribing to incoming notifications.
 */
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import type { PushNotificationData } from '../types';

// Configure how notifications are presented while the app is in the foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// ─── Permission + token ───────────────────────────────────────────────────────

/**
 * Request notification permission and return the Expo push token.
 * Returns null if permission is denied or device is not physical.
 */
export async function registerForPushNotifications(): Promise<string | null> {
  if (!Constants.isDevice) {
    console.warn('[Notifications] Push notifications only work on physical devices.');
    return null;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.warn('[Notifications] Permission not granted.');
    return null;
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Paired Notifications',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#F4A261',
    });
  }

  try {
    const token = await Notifications.getExpoPushTokenAsync();
    return token.data;
  } catch (err) {
    console.error('[Notifications] Failed to get push token:', err);
    return null;
  }
}

// ─── Subscriptions ────────────────────────────────────────────────────────────

type NotificationHandler = (data: PushNotificationData) => void;

/**
 * Subscribe to incoming notifications (foreground).
 * Returns an unsubscribe function.
 */
export function subscribeToNotifications(handler: NotificationHandler): () => void {
  const sub = Notifications.addNotificationReceivedListener((notification) => {
    const data = notification.request.content.data as unknown as PushNotificationData;
    handler(data);
  });
  return () => sub.remove();
}

/**
 * Subscribe to taps on notifications (background/killed).
 * Returns an unsubscribe function.
 */
export function subscribeToNotificationTaps(handler: NotificationHandler): () => void {
  const sub = Notifications.addNotificationResponseReceivedListener((response) => {
    const data = response.notification.request.content.data as unknown as PushNotificationData;
    handler(data);
  });
  return () => sub.remove();
}

// ─── Local notifications (for testing/offline scenarios) ──────────────────────

export async function sendLocalNotification(
  title: string,
  body: string,
  data?: PushNotificationData
): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content: { title, body, data: (data ?? {}) as Record<string, unknown> },
    trigger: null, // fire immediately
  });
}
