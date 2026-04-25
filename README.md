# Paired 🚌♿

> **Accessible rides, every time.**

Paired is a mobile app that connects elderly and disabled passengers with private bus drivers who are equipped to serve them. Think Uber — but purpose-built for accessibility.

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [Documentation](#documentation)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

Millions of elderly and disabled people face daily challenges with transportation. Standard ride-hailing apps are not designed with accessibility in mind. **Paired** bridges this gap by:

- Matching passengers with accessibility-equipped vehicles
- Running in the background so neither driver nor passenger has to keep the app open
- Supporting multiple accessibility needs (wheelchair, walker, vision impairment, etc.)
- Providing a simple, large-text interface optimised for elderly users

---

## Features

### Passenger
- 📍 Real-time map showing nearby accessible buses
- 🚌 One-tap ride request with accessibility preferences
- 🔔 Live ride status notifications
- 📜 Ride history with ratings
- 🆘 Emergency contact support

### Driver
- 📲 On/Off duty toggle with background location broadcasting
- ⚡ Instant ride request alerts (even with app closed)
- 🗺️ Turn-by-turn ride overview with passenger accessibility notes
- 💰 Earnings dashboard (today / week / month)
- 🔁 Background fetch for ride requests

### Platform
- Runs on **iOS** and **Android**
- Background location & task support
- Push notifications via Expo
- Secure token storage (Expo SecureStore)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | [Expo](https://expo.dev) (React Native) |
| Navigation | [Expo Router](https://expo.github.io/router/) (file-based) |
| State Management | [Zustand](https://zustand-demo.pmnd.rs/) |
| Maps | [react-native-maps](https://github.com/react-native-maps/react-native-maps) |
| Location | [expo-location](https://docs.expo.dev/versions/latest/sdk/location/) |
| Background Tasks | [expo-task-manager](https://docs.expo.dev/versions/latest/sdk/task-manager/) + [expo-background-fetch](https://docs.expo.dev/versions/latest/sdk/background-fetch/) |
| Notifications | [expo-notifications](https://docs.expo.dev/versions/latest/sdk/notifications/) |
| HTTP Client | [axios](https://axios-http.com/) (v1.13.5+) |
| Secure Storage | [expo-secure-store](https://docs.expo.dev/versions/latest/sdk/securestore/) |
| Language | TypeScript |

---

## Getting Started

See [docs/SETUP.md](docs/SETUP.md) for full setup instructions.

**Quick start:**

```bash
git clone https://github.com/Abdelrhmanx74/Paired
cd Paired
npm install
npx expo start
```

---

## Project Structure

```
Paired/
├── app/                      # Expo Router screens (file-based routing)
│   ├── _layout.tsx           # Root layout (session check)
│   ├── index.tsx             # Redirect based on auth/role
│   ├── (auth)/               # Unauthenticated screens
│   │   ├── login.tsx
│   │   └── register.tsx
│   ├── (passenger)/          # Passenger-only screens
│   │   ├── index.tsx         # Home map + ride request
│   │   ├── history.tsx
│   │   └── profile.tsx
│   └── (driver)/             # Driver-only screens
│       ├── index.tsx         # Dashboard
│       ├── active-ride.tsx
│       ├── earnings.tsx
│       └── profile.tsx
├── components/               # Shared UI components
├── constants/                # Colors, theme, config
├── hooks/                    # Custom React hooks
├── services/                 # API, location, notifications, bg tasks
├── store/                    # Zustand stores
├── types/                    # TypeScript type definitions
├── assets/                   # Images, logo, fonts
└── docs/                     # Documentation
```

---

## Documentation

| File | Description |
|---|---|
| [SETUP.md](docs/SETUP.md) | Local development setup, env vars, running the app |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | System architecture, component design, data flow |
| [FEATURES.md](docs/FEATURES.md) | Detailed feature specifications |
| [API.md](docs/API.md) | REST API endpoint reference |
| [DATABASE.md](docs/DATABASE.md) | Database schema and design |
| [BACKGROUND_TASKS.md](docs/BACKGROUND_TASKS.md) | Background location & fetch implementation |
| [DEPLOYMENT.md](docs/DEPLOYMENT.md) | Building and deploying to App Store / Play Store |
| [SECURITY.md](docs/SECURITY.md) | Security model, token handling, data privacy |
| [CONTRIBUTING.md](docs/CONTRIBUTING.md) | How to contribute to the project |
| [ROADMAP.md](docs/ROADMAP.md) | Planned features and milestones |

---

## License

MIT © Paired Team
