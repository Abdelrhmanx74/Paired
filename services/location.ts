/**
 * Location service
 *
 * Handles foreground and background GPS tracking.
 * Background tracking is registered as a TaskManager task so it
 * continues even when the app is minimised.
 */
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import {
  BACKGROUND_LOCATION_TASK,
  LOCATION_UPDATE_INTERVAL,
  BACKGROUND_UPDATE_INTERVAL,
} from '../constants/Config';
import type { Coordinates } from '../types';

// Callback invoked by the background task when a new position arrives
type LocationUpdateCallback = (coords: Coordinates) => void;
let _onLocationUpdate: LocationUpdateCallback | null = null;

// ─── Background task definition ───────────────────────────────────────────────
// Must be called at the module level (outside any component).

TaskManager.defineTask(BACKGROUND_LOCATION_TASK, async ({ data, error }) => {
  if (error) {
    console.error('[Location] Background task error:', error.message);
    return;
  }
  if (data) {
    const { locations } = data as { locations: Location.LocationObject[] };
    const latest = locations[locations.length - 1];
    if (latest && _onLocationUpdate) {
      _onLocationUpdate({
        latitude: latest.coords.latitude,
        longitude: latest.coords.longitude,
      });
    }
  }
});

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Request both foreground and background location permissions.
 * Returns true if at least foreground permission was granted.
 */
export async function requestLocationPermissions(): Promise<boolean> {
  const { status: fg } = await Location.requestForegroundPermissionsAsync();
  if (fg !== 'granted') return false;

  const { status: bg } = await Location.requestBackgroundPermissionsAsync();
  if (bg !== 'granted') {
    console.warn('[Location] Background permission not granted – tracking limited to foreground.');
  }
  return true;
}

/**
 * Get the device's current position (one-shot).
 */
export async function getCurrentPosition(): Promise<Coordinates | null> {
  try {
    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });
    return {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
    };
  } catch (err) {
    console.error('[Location] getCurrentPosition failed:', err);
    return null;
  }
}

/**
 * Start watching location in the foreground.
 * Returns a subscription that should be removed when no longer needed.
 */
export async function startForegroundTracking(
  onUpdate: LocationUpdateCallback
): Promise<Location.LocationSubscription | null> {
  try {
    return await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        timeInterval: LOCATION_UPDATE_INTERVAL,
        distanceInterval: 10, // meters
      },
      (location) =>
        onUpdate({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        })
    );
  } catch (err) {
    console.error('[Location] startForegroundTracking failed:', err);
    return null;
  }
}

/**
 * Start background location tracking.
 * The onUpdate callback will be invoked from the TaskManager task.
 */
export async function startBackgroundTracking(
  onUpdate: LocationUpdateCallback
): Promise<void> {
  _onLocationUpdate = onUpdate;
  const isAlreadyRunning = await Location.hasStartedLocationUpdatesAsync(
    BACKGROUND_LOCATION_TASK
  );
  if (isAlreadyRunning) return;

  await Location.startLocationUpdatesAsync(BACKGROUND_LOCATION_TASK, {
    accuracy: Location.Accuracy.Balanced,
    timeInterval: BACKGROUND_UPDATE_INTERVAL,
    distanceInterval: 20, // meters
    showsBackgroundLocationIndicator: true, // iOS blue bar
    foregroundService: {
      notificationTitle: 'Paired – tracking active',
      notificationBody: 'Your location is being shared with your driver.',
      notificationColor: '#1E3A5F',
    },
  });
}

/**
 * Stop background location tracking.
 */
export async function stopBackgroundTracking(): Promise<void> {
  _onLocationUpdate = null;
  const isRunning = await Location.hasStartedLocationUpdatesAsync(BACKGROUND_LOCATION_TASK);
  if (isRunning) {
    await Location.stopLocationUpdatesAsync(BACKGROUND_LOCATION_TASK);
  }
}

/**
 * Reverse geocode coordinates to a human-readable address string.
 */
export async function reverseGeocode(coords: Coordinates): Promise<string> {
  try {
    const [result] = await Location.reverseGeocodeAsync(coords);
    if (!result) return 'Unknown location';
    const parts = [result.street, result.district, result.city].filter(Boolean);
    return parts.join(', ');
  } catch {
    return 'Unknown location';
  }
}

/**
 * Calculate straight-line distance between two coordinates (km).
 */
export function haversineDistance(a: Coordinates, b: Coordinates): number {
  const R = 6371;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const haversineValue =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(haversineValue), Math.sqrt(1 - haversineValue));
}

function toRad(deg: number) {
  return (deg * Math.PI) / 180;
}
