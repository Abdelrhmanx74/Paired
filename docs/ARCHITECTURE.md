# Architecture

A high-level overview of how Paired is structured, how data flows, and how the mobile client communicates with the backend.

---

## 1 · System overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        Mobile App (Expo)                        │
│                                                                 │
│  ┌──────────────┐   ┌──────────────┐   ┌──────────────────┐    │
│  │  Auth Screens│   │ Passenger UI │   │   Driver UI      │    │
│  └──────┬───────┘   └──────┬───────┘   └────────┬─────────┘    │
│         │                  │                    │               │
│         └──────────────────┼────────────────────┘               │
│                            ▼                                    │
│              ┌─────────────────────────┐                       │
│              │      Zustand Stores      │                       │
│              │  authStore  rideStore    │                       │
│              └────────────┬────────────┘                       │
│                           │                                    │
│              ┌────────────▼────────────┐                       │
│              │        Services          │                       │
│              │  api.ts  location.ts     │                       │
│              │  notifications.ts        │                       │
│              │  backgroundFetch.ts      │                       │
│              └────────────┬────────────┘                       │
│                           │ HTTPS                               │
└───────────────────────────┼─────────────────────────────────────┘
                            │
            ┌───────────────▼───────────────┐
            │         REST API Server         │
            │  Node.js / Express / NestJS     │
            │                                 │
            │  /auth  /passengers  /drivers   │
            │  /rides  /notifications          │
            └───────────────┬─────────────────┘
                            │
            ┌───────────────▼───────────────┐
            │           Database              │
            │   PostgreSQL + PostGIS           │
            │   (geospatial ride matching)    │
            └─────────────────────────────────┘
```

---

## 2 · Mobile client architecture

### Navigation (Expo Router)

Expo Router uses file-based routing — the file path in `app/` IS the URL.

```
app/
  index.tsx            → /            (redirect to auth or home)
  (auth)/
    login.tsx          → /(auth)/login
    register.tsx       → /(auth)/register
  (passenger)/
    index.tsx          → /(passenger)/
    history.tsx        → /(passenger)/history
    profile.tsx        → /(passenger)/profile
  (driver)/
    index.tsx          → /(driver)/
    active-ride.tsx    → /(driver)/active-ride
    earnings.tsx       → /(driver)/earnings
    profile.tsx        → /(driver)/profile
```

Route groups `(auth)`, `(passenger)`, `(driver)` are not part of the URL — they are just a way to scope layouts.

### State management (Zustand)

Two stores:

| Store | Responsibility |
|---|---|
| `authStore` | Current user, tokens, login/register/logout |
| `rideStore` | Active ride request, ride lifecycle, history |

Stores call services directly. Components never call the API directly.

### Services layer

| File | Responsibility |
|---|---|
| `services/api.ts` | Axios client with auth interceptors + all API calls |
| `services/location.ts` | GPS permission, foreground watch, background task setup |
| `services/notifications.ts` | Expo push token, notification subscriptions |
| `services/backgroundFetch.ts` | Background fetch task (periodic ride polling) |

### Hooks

Custom hooks wrap services for use in components:

| Hook | Purpose |
|---|---|
| `useLocation` | Manages location permission + subscription lifecycle |
| `useNotifications` | Registers push token, subscribes to events |

---

## 3 · Authentication flow

```
App start
   │
   ▼
_layout.tsx calls authStore.loadSession()
   │
   ├─ No token stored? → redirect to /(auth)/login
   │
   └─ Token found? → GET /auth/me
         │
         ├─ 200 OK → set user in store → redirect based on role
         │                 passenger → /(passenger)
         │                 driver   → /(driver)
         │
         └─ 401 → token expired → try refresh token
               │
               ├─ refresh OK → retry /auth/me
               └─ refresh fails → clear tokens → /(auth)/login
```

Tokens are stored in **Expo SecureStore** (encrypted, not accessible via ADB/file browser).

---

## 4 · Ride lifecycle

### Passenger flow

```
Passenger opens app → sees map
  │
  ▼
Enters pickup + drop-off → taps "Request Bus"
  │
  ▼
POST /rides → status: requested
  │
  ▼
Waiting for driver acceptance (polling or WebSocket)
  │
  ├─ Driver accepts → status: accepted → show driver ETA
  ├─ Driver en route → status: driver_en_route
  ├─ Driver arrives → status: arrived → notification
  ├─ Ride starts → status: in_progress → background location on
  └─ Ride completes → status: completed → rating prompt
```

### Driver flow

```
Driver opens app → toggles "On Duty"
  │
  ▼
Background fetch registered → location broadcasting starts
  │
  ▼
New ride request arrives (push notification or background fetch)
  │
  ▼
Driver accepts / declines
  │
  ├─ Accept → navigate to pickup → mark arrived → start ride → complete
  └─ Decline → request reassigned
```

---

## 5 · Background operation

Paired needs to work even when the app is minimised:

| Feature | Mechanism |
|---|---|
| Driver location updates | `expo-location` background task via `TaskManager` |
| New ride request polling | `expo-background-fetch` task (15 min interval) |
| Real-time push alerts | Expo push notifications (APNs / FCM) |

See [BACKGROUND_TASKS.md](BACKGROUND_TASKS.md) for implementation details.

---

## 6 · Data flow diagram

```
User action (tap)
     │
     ▼
Screen component
     │  calls action on
     ▼
Zustand store
     │  calls
     ▼
Service function (api.ts / location.ts)
     │  HTTP request
     ▼
REST API
     │  DB query
     ▼
PostgreSQL
     │  response
     ▼ (reverse order)
Store updates state
     │
     ▼
React re-renders screen
```

---

## 7 · Security considerations

- All tokens stored in `SecureStore` (AES-256 on iOS Keychain / Android Keystore)
- Axios interceptor auto-refreshes expired access tokens
- Role-based routing (passenger vs driver routes are separate)
- No sensitive data in `EXPO_PUBLIC_*` env vars

See [SECURITY.md](SECURITY.md) for the full security model.
