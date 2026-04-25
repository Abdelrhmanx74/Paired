# Deployment Guide

How to build Paired for production and submit to the App Store and Google Play.

---

## Prerequisites

- Expo account: https://expo.dev
- Apple Developer account (iOS): https://developer.apple.com
- Google Play Console account (Android): https://play.google.com/console
- EAS CLI installed: `npm install -g eas-cli`
- Logged in: `eas login`

---

## 1 · Configure EAS

```bash
eas build:configure
```

This creates `eas.json` with build profiles. The default profiles are:

```json
{
  "cli": { "version": ">= 12.0.0" },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "preview": {
      "distribution": "internal"
    },
    "production": {
      "autoIncrement": true
    }
  },
  "submit": {
    "production": {}
  }
}
```

---

## 2 · Environment variables for production

Create `.env.production`:

```
EXPO_PUBLIC_API_URL=https://api.paired.app/v1
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=<your_production_key>
```

Pass them to EAS builds using `eas secret`:

```bash
eas secret:create --scope project --name EXPO_PUBLIC_API_URL --value "https://api.paired.app/v1"
eas secret:create --scope project --name EXPO_PUBLIC_GOOGLE_MAPS_API_KEY --value "AIza..."
```

---

## 3 · Build for Android

### Development build (internal testing)

```bash
eas build --profile development --platform android
```

### Production APK / AAB

```bash
eas build --profile production --platform android
```

EAS will:
1. Upload code to Expo build servers
2. Run `expo prebuild` to generate native code
3. Build the Android project with Gradle
4. Sign with your keystore (managed by EAS or your own)
5. Return a download URL for the `.aab` file

### Submit to Google Play

```bash
eas submit --platform android
```

You will need to:
- Provide your Google Play service account JSON key
- Choose the release track (internal → alpha → beta → production)

---

## 4 · Build for iOS

### Development build

```bash
eas build --profile development --platform ios
```

### Production build

```bash
eas build --profile production --platform ios
```

EAS will:
1. Create/reuse your Apple certificates and provisioning profiles
2. Build the Xcode project
3. Sign with your distribution certificate

### Submit to App Store Connect

```bash
eas submit --platform ios
```

You will need:
- App Store Connect API key (issuer ID + key ID + .p8 file)
- App record already created in App Store Connect

---

## 5 · OTA (over-the-air) updates

For JS-only updates (no native code changes) you can use EAS Update:

```bash
npx expo install expo-updates
eas update --branch production --message "Fix: booking button text"
```

Users will receive the update silently on next app launch.

> ⚠️ OTA updates cannot change native permissions, native modules, or `app.json` metadata.

---

## 6 · App Store assets

### iOS (App Store Connect)

| Asset | Size |
|---|---|
| App icon | 1024 × 1024 px PNG (no alpha) |
| Screenshots | 6.7", 6.1", 5.5" iPhone; 12.9" iPad |
| Preview video (optional) | Up to 30 s, 1080p |
| Privacy Policy URL | Required |
| Support URL | Required |

### Android (Google Play)

| Asset | Size |
|---|---|
| App icon | 512 × 512 px PNG |
| Feature graphic | 1024 × 500 px |
| Screenshots | Phone (min 2), Tablet (optional) |
| Privacy Policy URL | Required |

---

## 7 · App Store review tips

**Accessibility app category:** Submit under **Medical** or **Lifestyle** depending on focus.

**Location background usage:** You **must** demonstrate why background location is needed. In your review notes, explain:

> "This app provides accessible transportation for elderly and disabled passengers. The driver app requires continuous background location to show passengers where their bus is and to accept ride requests even when the app is minimised."

**Push notifications:** Test that notifications work before submission.

---

## 8 · CI/CD with GitHub Actions

Example `.github/workflows/eas-build.yml`:

```yaml
name: EAS Build

on:
  push:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20 }
      - run: npm ci
      - uses: expo/expo-github-action@v8
        with:
          expo-version: latest
          token: ${{ secrets.EXPO_TOKEN }}
      - run: eas build --non-interactive --platform all --profile production
```

---

## 9 · Post-launch checklist

- [ ] API server is deployed with HTTPS
- [ ] PostgreSQL with PostGIS is set up and migrated
- [ ] Expo push notification service is configured
- [ ] Google Maps API key is restricted to bundle ID
- [ ] Error monitoring (Sentry) is integrated
- [ ] Crash reporting is enabled
- [ ] Analytics (Amplitude / Mixpanel) is set up
- [ ] Privacy policy page is live
- [ ] Terms of service page is live
- [ ] Support email is configured
