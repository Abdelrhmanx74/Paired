# Roadmap

Planned features and milestones for Paired.

---

## Version 1.0 – MVP (current)

Core ride-hailing flow for accessible transportation.

### ✅ Completed

- [x] Expo app scaffold with TypeScript
- [x] Expo Router file-based navigation
- [x] Passenger and driver authentication (register / login)
- [x] Passenger home screen with map + ride request
- [x] Ride status tracking (requested → accepted → in progress → completed)
- [x] Driver dashboard with on/off duty toggle
- [x] Driver ride request accept/decline
- [x] Active ride screen with map + passenger info
- [x] Earnings dashboard
- [x] Background location tracking (driver)
- [x] Background fetch for ride requests
- [x] Push notification integration
- [x] Ride history with ratings
- [x] Passenger/driver profile screens
- [x] Accessibility need selection at registration
- [x] Secure token storage

### 🚧 In progress (before 1.0 launch)

- [ ] Backend API (Node.js / NestJS + PostgreSQL + PostGIS)
- [ ] Real-time WebSocket events (replace polling with live updates)
- [ ] Google Maps integration (route display, directions)
- [ ] Address autocomplete (Google Places API)
- [ ] Fare calculation (distance-based)
- [ ] Driver vehicle management screen
- [ ] Admin panel (web)

---

## Version 1.1 – Quality & Safety

- [ ] Emergency SOS button on active ride screen (calls emergency contact + alerts operations)
- [ ] In-app chat between passenger and driver
- [ ] Scheduled rides (book in advance)
- [ ] Ride cancellation penalty system
- [ ] Driver ID verification (document upload)
- [ ] Vehicle accessibility verification photos
- [ ] Offline mode: cache last known state in SQLite

---

## Version 1.2 – Fleet Management

- [ ] Multi-passenger scheduling (shared bus routes)
- [ ] Route optimisation for multiple pickups
- [ ] Driver shift management
- [ ] Fleet owner / operator role
- [ ] Operations dashboard (web)
- [ ] Real-time fleet map for dispatchers

---

## Version 2.0 – Scale & Platform

- [ ] Arabic localisation (RTL support)
- [ ] Payments integration (Fawry / PayMob / Stripe)
- [ ] Subscription plans for frequent passengers
- [ ] Corporate accounts (hospitals, care homes)
- [ ] Driver incentive programs
- [ ] Passenger loyalty rewards
- [ ] iOS and Android widgets (ride status at a glance)
- [ ] Apple Watch / Wear OS companion app

---

## Future ideas (backlog)

- AI-powered demand forecasting (predict busy times/areas)
- Voice-guided interface (for visually impaired passengers)
- Integration with hospital appointment systems
- Medication reminder integration
- Multi-city expansion
- Government / municipality API integration
- Carbon footprint tracking (shared rides = lower emissions)

---

## How to influence the roadmap

1. Open a GitHub Issue with the `enhancement` label
2. Describe the feature and its value to passengers or drivers
3. Features with the most community interest will be prioritised
