/**
 * useNotifications – registers for push notifications on mount
 * and provides the Expo push token.
 */
import { useEffect, useState } from 'react';
import {
  registerForPushNotifications,
  subscribeToNotifications,
  subscribeToNotificationTaps,
} from '../services/notifications';
import type { PushNotificationData } from '../types';

interface NotificationState {
  pushToken: string | null;
  lastNotification: PushNotificationData | null;
}

export function useNotifications(
  onNotification?: (data: PushNotificationData) => void,
  onTap?: (data: PushNotificationData) => void
): NotificationState {
  const [state, setState] = useState<NotificationState>({
    pushToken: null,
    lastNotification: null,
  });

  useEffect(() => {
    registerForPushNotifications().then((token) => {
      setState((s) => ({ ...s, pushToken: token }));
    });
  }, []);

  useEffect(() => {
    const unsubFg = subscribeToNotifications((data) => {
      setState((s) => ({ ...s, lastNotification: data }));
      onNotification?.(data);
    });
    const unsubTap = subscribeToNotificationTaps((data) => {
      onTap?.(data);
    });
    return () => {
      unsubFg();
      unsubTap();
    };
  }, [onNotification, onTap]);

  return state;
}
