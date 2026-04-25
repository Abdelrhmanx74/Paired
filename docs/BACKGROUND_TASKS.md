# Background Tasks

Paired heavily relies on background execution. This document explains how each background feature works, how to test it, and known limitations per platform.

---

## Overview

| Feature | Technology | Use case |
|---|---|---|
| Background location | `expo-location` + `expo-task-manager` | Continuously broadcast driver location |
| Background fetch | `expo-background-fetch` | Poll for new ride requests when app is closed |
| Push notifications | `expo-notifications` + APNs/FCM | Instant ride request alerts |

---

## 1 · Background location (driver)

### How it works

When a driver goes **on duty**, the app:

1. Requests `ACCESS_BACKGROUND_LOCATION` permission (Android) / `NSLocationAlwaysUsageDescription` (iOS)
2. Calls `Location.startLocationUpdatesAsync(BACKGROUND_LOCATION_TASK, options)` which registers a **TaskManager** task
3. The OS calls the task every time the device moves more than 20 m or every 15 s (whichever comes first)
4. Inside the task, the new coordinates are sent to the API via `driverApi.updateLocation()`

### Task definition

The task is defined at module level in `services/location.ts`:

```typescript
TaskManager.defineTask(BACKGROUND_LOCATION_TASK, ({ data, error }) => {
  if (error) { /* log and return */ }
  const { locations } = data;
  const latest = locations[locations.length - 1];
  if (latest && _onLocationUpdate) {
    _onLocationUpdate({ latitude: latest.coords.latitude, longitude: latest.coords.longitude });
  }
});
```

> ⚠️ Task definitions **must** be at the module level, outside any React component or function. They are registered when the JS bundle loads.

### iOS specifics

- Requires `UIBackgroundModes: ["location"]` in `Info.plist` (set in `app.json` → `ios.infoPlist`)
- Shows a blue status bar while tracking is active
- The app must have `NSLocationAlwaysAndWhenInUseUsageDescription` set

### Android specifics

- Requires `ACCESS_BACKGROUND_LOCATION` permission (separate from fine location on Android 10+)
- A persistent **foreground service notification** is required (configured in `startLocationUpdatesAsync` via `foregroundService` option)
- The notification is automatically created by `expo-location`

### Stopping background location

When the driver goes off duty:

```typescript
await Location.stopLocationUpdatesAsync(BACKGROUND_LOCATION_TASK);
```

---

## 2 · Background fetch (driver)

### How it works

Background fetch is a periodic wake-up mechanism:

1. `BackgroundFetch.registerTaskAsync(BACKGROUND_FETCH_TASK, options)` is called when driver goes on duty
2. The OS wakes up the app periodically (iOS: minimum 15 min; Android: typically 5–15 min depending on battery optimisation)
3. The task calls `GET /rides/pending` to check for new ride requests
4. If a pending request is found, a **local notification** is triggered immediately

### Task definition (`services/backgroundFetch.ts`)

```typescript
TaskManager.defineTask(BACKGROUND_FETCH_TASK, async () => {
  const { data } = await driverApi.getActiveRideRequest();
  if (data.data) {
    await sendLocalNotification('🚌 New ride request!', `Pickup: ${data.data.pickupLocation.formattedAddress}`);
    return BackgroundFetch.BackgroundFetchResult.NewData;
  }
  return BackgroundFetch.BackgroundFetchResult.NoData;
});
```

### Return values

| Value | Meaning |
|---|---|
| `NewData` | New data was fetched and processed |
| `NoData` | Nothing to fetch |
| `Failed` | An error occurred |

Return the correct value so iOS can optimise future wake-up intervals.

### Caveats

- **iOS**: The 15-minute interval is a minimum. iOS may delay the task based on battery, usage patterns, and low-power mode. For near-realtime delivery, **push notifications are preferred**.
- **Android**: Background fetch is more reliable but still subject to battery optimisations (Doze mode). Use `stopOnTerminate: false` and `startOnBoot: true`.
- **Expo Go**: Background fetch does not work in Expo Go. You need a development build.

---

## 3 · Push notifications (preferred for instant delivery)

Push notifications bypass the 15-minute background fetch limit entirely.

### Flow

```
Backend emits event (e.g. new ride request)
   │
   ▼
Backend looks up driver's Expo push token in push_tokens table
   │
   ▼
Backend calls Expo Push API: POST https://exp.host/--/api/v2/push/send
   │
   ▼
Expo routes to APNs (iOS) or FCM (Android)
   │
   ▼
Device receives notification
   │
   ├─ App foreground → notification handler fires → update store
   └─ App background/killed → system notification → user taps → deep link
```

### Client setup

```typescript
// Register for push notifications and get token
const token = await registerForPushNotifications();

// Send token to backend so it can push to this device
await api.post('/auth/push-token', { token });
```

### Backend example (Node.js)

```javascript
const { Expo } = require('expo-server-sdk');
const expo = new Expo();

async function notifyDriver(pushToken, rideId, passengerName) {
  if (!Expo.isExpoPushToken(pushToken)) return;
  await expo.sendPushNotificationsAsync([{
    to: pushToken,
    title: '🚌 New ride request!',
    body: `Passenger: ${passengerName}`,
    data: { type: 'ride_request', rideId },
    priority: 'high',
    channelId: 'default',
  }]);
}
```

---

## 4 · Testing background tasks

### Simulate background fetch

```bash
# Expo dev tools → Background Tasks tab (development build only)
# Or trigger manually in React Native debugger:
await BackgroundFetch.performFetchAsync(BACKGROUND_FETCH_TASK);
```

### Simulate background location

In the iOS Simulator:
- **Features → Location → Freeway Drive** — simulates movement

In Android Emulator:
- **Extended Controls (⋮) → Location → Routes** — play a GPX route

### Debug logging

```typescript
// Check if background fetch is registered
const status = await BackgroundFetch.getStatusAsync();
console.log('Background fetch status:', status);

// List all registered tasks
const tasks = await TaskManager.getRegisteredTasksAsync();
console.log('Registered tasks:', tasks);
```

---

## 5 · Required permissions

### iOS (`app.json` → `ios.infoPlist`)

```json
{
  "NSLocationAlwaysAndWhenInUseUsageDescription": "...",
  "NSLocationAlwaysUsageDescription": "...",
  "NSLocationWhenInUseUsageDescription": "...",
  "UIBackgroundModes": ["location", "fetch", "remote-notification"]
}
```

### Android (`app.json` → `android.permissions`)

```json
[
  "ACCESS_FINE_LOCATION",
  "ACCESS_COARSE_LOCATION",
  "ACCESS_BACKGROUND_LOCATION",
  "FOREGROUND_SERVICE",
  "RECEIVE_BOOT_COMPLETED",
  "POST_NOTIFICATIONS"
]
```

---

## 6 · Battery optimisation tips

- Use `Accuracy.Balanced` (not `High`) for background tracking — sufficient for bus routes
- Use `distanceInterval: 20` to only fire on meaningful movement
- Stop background location when ride is completed
- Unregister background fetch when driver goes off duty
- Prefer push notifications over polling for latency-critical events
