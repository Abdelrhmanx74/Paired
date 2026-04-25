# Setup Guide

Everything you need to get Paired running locally.

---

## Prerequisites

| Tool | Minimum Version | Install |
|---|---|---|
| Node.js | 20 LTS | https://nodejs.org |
| npm | 10 | bundled with Node |
| Expo CLI | latest | `npm i -g expo-cli` |
| Git | any | https://git-scm.com |
| iOS Simulator (optional) | Xcode 15+ | macOS only |
| Android Studio (optional) | Giraffe+ | https://developer.android.com/studio |

> **Tip:** The fastest way to test on a physical device is the **Expo Go** app ([iOS](https://apps.apple.com/app/expo-go/id982107779) / [Android](https://play.google.com/store/apps/details?id=host.exp.exponent)).  
> Note that background tasks require a **development build**, not Expo Go.

---

## 1 · Clone & install

```bash
git clone https://github.com/Abdelrhmanx74/Paired
cd Paired
npm install
```

---

## 2 · Environment variables

Create a `.env` file in the project root (copy from the example):

```bash
cp .env.example .env
```

| Variable | Description | Example |
|---|---|---|
| `EXPO_PUBLIC_API_URL` | Your backend API base URL | `https://api.paired.app/v1` |
| `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` | Google Maps key (Android) | `AIza…` |

> All `EXPO_PUBLIC_*` variables are embedded at build time and safe to commit to version control **only if they contain no secrets**.  
> Never put private keys in `EXPO_PUBLIC_*` variables.

### Getting a Google Maps key

1. Open [Google Cloud Console](https://console.cloud.google.com/)
2. Create a project → Enable **Maps SDK for Android** and **Maps SDK for iOS**
3. Create credentials → API key → restrict to your bundle ID
4. Add to `.env`: `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your_key`
5. Add to `app.json` under `android.config.googleMaps.apiKey`

---

## 3 · Run the development server

```bash
# Start Expo dev server (opens a browser QR code)
npx expo start

# Or target a specific platform
npx expo start --ios
npx expo start --android
```

Scan the QR code with Expo Go on your phone, or press `i`/`a` in the terminal to open a simulator.

---

## 4 · Development build (required for background features)

Background location and background fetch do **not** work in Expo Go.  
You need to create a development build:

```bash
# Install EAS CLI
npm install -g eas-cli

# Log in to Expo
eas login

# Configure EAS
eas build:configure

# Build a development client for Android
eas build --profile development --platform android

# Build a development client for iOS
eas build --profile development --platform ios
```

Once installed on your device, start the dev server with:

```bash
npx expo start --dev-client
```

---

## 5 · Running on a physical Android device (without EAS)

```bash
# Enable USB debugging on your device, then:
npx expo run:android
```

---

## 6 · Folder structure conventions

```
app/           Screen files — each file = one route (Expo Router)
components/    Reusable React Native components
constants/     Colors, theme tokens, config values
hooks/         Custom React hooks
services/      API client, location, notifications, background tasks
store/         Zustand global state stores
types/         Shared TypeScript interfaces and enums
assets/        Static files: images, logo, fonts
docs/          This documentation
```

---

## 7 · Linting & type-checking

```bash
# TypeScript type check
npx tsc --noEmit

# Expo lint (ESLint preset)
npx expo lint
```

---

## 8 · Common issues

### "Location permission denied"

- iOS Simulator: go to **Features → Location → Custom Location** in the simulator menu
- Android Emulator: go to **Extended Controls → Location** to set a mock location
- Physical device: go to app settings and enable Location → Always

### "Background task not running"

Background tasks are only available in development builds (not Expo Go).  
See [BACKGROUND_TASKS.md](BACKGROUND_TASKS.md) for debugging tips.

### "Cannot connect to API"

Make sure `EXPO_PUBLIC_API_URL` is set in `.env` and your backend is running.  
For local development you can use `ngrok` to tunnel your local server:

```bash
ngrok http 3000
# Then set EXPO_PUBLIC_API_URL=https://<your-ngrok-id>.ngrok.io/v1
```

---

## 9 · Backend setup

The Paired mobile app expects a REST API.  
See [API.md](API.md) for the full endpoint spec.

A reference Node.js / Express backend will be added to the `backend/` directory in a future release.  
Until then, you can mock all API responses using [msw](https://mswjs.io/) or [json-server](https://github.com/typicode/json-server).

---

## Next steps

- [ARCHITECTURE.md](ARCHITECTURE.md) — understand how the pieces fit together
- [FEATURES.md](FEATURES.md) — detailed feature specs
- [CONTRIBUTING.md](CONTRIBUTING.md) — how to submit changes
