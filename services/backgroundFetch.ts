/**
 * Background fetch task – polls for new ride requests when the driver's app
 * is in the background.  Expo Background Fetch wakes the app periodically
 * (iOS: ~15 min minimum; Android: more flexible) to run this task.
 */
import * as BackgroundFetch from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';
import { BACKGROUND_FETCH_TASK } from '../constants/Config';
import { driverApi } from './api';
import { sendLocalNotification } from './notifications';

// ─── Task definition ─────────────────────────────────────────────────────────
// Must be at module level – outside components.

TaskManager.defineTask(BACKGROUND_FETCH_TASK, async () => {
  try {
    const { data: response } = await driverApi.getActiveRideRequest();
    const pending = response.data;

    if (pending) {
      await sendLocalNotification(
        '🚌 New ride request!',
        `Pickup: ${pending.pickupLocation.formattedAddress}`,
        { type: 'ride_request', rideId: pending.id }
      );
      return BackgroundFetch.BackgroundFetchResult.NewData;
    }

    return BackgroundFetch.BackgroundFetchResult.NoData;
  } catch {
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

// ─── Registration helpers ─────────────────────────────────────────────────────

export async function registerBackgroundFetch(): Promise<void> {
  const status = await BackgroundFetch.getStatusAsync();

  if (
    status === BackgroundFetch.BackgroundFetchStatus.Restricted ||
    status === BackgroundFetch.BackgroundFetchStatus.Denied
  ) {
    console.warn('[BackgroundFetch] Permission not available.');
    return;
  }

  const isRegistered = await TaskManager.isTaskRegisteredAsync(BACKGROUND_FETCH_TASK);
  if (isRegistered) return;

  await BackgroundFetch.registerTaskAsync(BACKGROUND_FETCH_TASK, {
    minimumInterval: 60 * 15, // 15 minutes
    stopOnTerminate: false,   // keep running after app is killed
    startOnBoot: true,        // restart on device reboot
  });
}

export async function unregisterBackgroundFetch(): Promise<void> {
  const isRegistered = await TaskManager.isTaskRegisteredAsync(BACKGROUND_FETCH_TASK);
  if (isRegistered) {
    await BackgroundFetch.unregisterTaskAsync(BACKGROUND_FETCH_TASK);
  }
}
