# Feature Specifications

Detailed description of every feature in the Paired app.

---

## 1 · Authentication

### 1.1 Registration

**Passenger registration**
- Name, email, phone, password (min 8 chars)
- Select accessibility needs (multi-select chips)
- Optional: emergency contact name/phone
- Role: passenger (default)

**Driver registration**
- Name, email, phone, password
- License number
- Role: driver
- Vehicle details are added separately (admin-verified)

**Validation rules**
- Email must be valid format
- Phone must be a valid international number
- Password strength: min 8 chars (enforced client-side; backend enforces complexity)
- Duplicate email returns HTTP 409

### 1.2 Login

- Email + password
- "Show/hide password" toggle
- Error banner for invalid credentials
- Redirect to role-appropriate home screen on success

### 1.3 Session persistence

- Access token (short-lived, e.g. 1 h) stored in SecureStore
- Refresh token (long-lived, e.g. 30 d) stored in SecureStore
- On app launch, token is validated; if expired, refresh is attempted automatically
- On logout, both tokens are deleted from SecureStore and invalidated server-side

---

## 2 · Passenger features

### 2.1 Home screen – map view

- Full-screen MapView centered on the user's current location
- "My location" button (re-centers map)
- Passenger can tap anywhere on the map to set a drop-off pin
- Tap the pin or address bar to edit the drop-off address

### 2.2 Booking a ride

1. App auto-fills pickup address via reverse geocoding
2. Passenger sets destination by tapping the map or typing in the address bar
3. "Request Bus" button triggers `POST /rides`
4. A loading indicator is shown while searching for drivers

### 2.3 Live ride tracking

After a driver accepts:
- Ride status card replaces the booking form
- Status updates: accepted → driver en route → arrived → in progress → completed
- Driver's location shown on map (bus marker)
- Estimated arrival time shown

### 2.4 Cancellation

- Passenger can cancel any ride in `requested` or `accepted` status
- Confirmation dialog before sending cancel request
- No penalty for first cancellation per day (backend-enforced)

### 2.5 Ride history

- Flat list of past rides, newest first
- Each card shows: date, status, pickup/drop-off, driver name, duration, distance, fare
- Star rating prompt for completed rides without a rating

### 2.6 Passenger profile

- View name, email, phone
- Accessibility needs summary
- Emergency contact details
- Ratings summary
- Sign out

---

## 3 · Driver features

### 3.1 On/Off duty toggle

- **Off duty (default):** driver is not visible to passengers; no background tasks run
- **On duty:** background location broadcasting starts; background fetch registers; location is sent to the server every 10 seconds (foreground) / 15 minutes (background minimum)

### 3.2 Ride request notification

When on duty, drivers receive new ride requests:
- **Foreground:** request card appears in the Dashboard tab with Accept/Decline buttons
- **Background:** push notification is delivered with passenger name and pickup address
- **Killed:** background fetch polls for pending requests every 15 min (iOS minimum) and triggers a local notification

Request card shows:
- Passenger name + initial avatar
- Accessibility needs (if any) — highlighted in amber
- Pickup and drop-off addresses
- Any special notes from the passenger
- Request timestamp

### 3.3 Accepting a ride

- Tapping Accept calls `PATCH /rides/:id/accept`
- Dashboard transitions to showing the Active Ride tab badge
- Active Ride tab shows map with route from driver → pickup

### 3.4 Active ride screen

Map-based screen showing:
- Driver's current location (bus marker)
- Pickup location (green pin)
- Drop-off location (orange pin)
- Dashed polyline showing the route
- Ride info panel at the bottom with passenger details

Actions:
- **"Passenger On Board – Start Ride"**: enabled when status = `arrived` (driver has reached pickup)
- **"Complete Ride"**: enabled when status = `in_progress`

### 3.5 Earnings dashboard

Segmented control to switch between Today / This Week / This Month.

Stats shown:
- Total earnings (EGP)
- Rides completed
- Average earnings per ride

Tips section with actionable advice.

### 3.6 Driver profile

- View and display personal info, vehicle info, accessibility features
- Sign out

---

## 4 · Accessibility features

Paired is built for both elderly/disabled **passengers** and drivers who serve them.

### For passengers

- **Large text sizes** throughout the UI
- **High-contrast colour palette** (deep navy + warm orange)
- **Minimal interaction depth** — booking a ride takes 3 taps maximum
- **Accessibility labels** on all interactive elements (screen reader support)
- **Accessibility needs display** on booking + ride cards so drivers can prepare
- **Emergency contact** stored and accessible in profile

### For the app itself

- All `TouchableOpacity` elements have `accessibilityRole` and `accessibilityLabel`
- `accessibilityState={{ checked }}` on radio/checkbox controls
- `accessibilityHint` on complex controls
- Text does not rely solely on colour to convey information

---

## 5 · Notifications

| Event | Recipient | Type |
|---|---|---|
| New ride request | Driver | Push (APNs / FCM) |
| Driver accepted | Passenger | Push |
| Driver en route | Passenger | Push |
| Driver arrived | Passenger | Push |
| Ride completed | Both | Push |
| Ride cancelled | Both | Push |
| No drivers found | Passenger | Push |

Notification deep links will open the relevant screen when tapped.

---

## 6 · Background operation

### Background location (driver)

- Expo Location background task runs continuously while driver is on duty
- Location updates sent to API every 5 s (foreground) / 15+ s (background)
- iOS shows blue bar; Android shows persistent notification
- Stopped automatically when driver goes off duty or completes a ride

### Background fetch (driver)

- `expo-background-fetch` polls for pending ride requests
- iOS: minimum 15-minute interval (OS may extend this)
- Android: more flexible, can be ~5–10 minutes
- If a pending request is found, a local notification is shown immediately

See [BACKGROUND_TASKS.md](BACKGROUND_TASKS.md) for implementation details.

---

## 7 · Offline behaviour

| Scenario | Behaviour |
|---|---|
| No internet on login | Error banner "Check your connection" |
| No internet while waiting for ride | Last known state shown; retry on reconnect |
| No internet during active ride | Map still shows cached tiles; location continues |
| Driver loses connection | Location updates queued and retried |

Full offline support (local SQLite cache) is planned for v2.0. See [ROADMAP.md](ROADMAP.md).
