# REST API Reference

Base URL: `https://api.paired.app/v1`

All endpoints (except `/auth/login` and `/auth/register`) require:

```
Authorization: Bearer <access_token>
Content-Type: application/json
```

---

## Authentication

### POST /auth/register

Register a new user.

**Request body**

```json
{
  "name": "Jane Smith",
  "email": "jane@example.com",
  "phone": "+201001234567",
  "password": "Str0ng!Pass",
  "role": "passenger",
  "accessibilityNeeds": ["Wheelchair", "Vision impaired"]
}
```

**Response 201**

```json
{
  "success": true,
  "data": {
    "user": { "id": "usr_abc", "name": "Jane Smith", "role": "passenger", ... },
    "tokens": {
      "accessToken": "eyJ…",
      "refreshToken": "eyJ…",
      "expiresAt": 1735000000
    }
  }
}
```

**Errors:** `400` validation, `409` email already exists

---

### POST /auth/login

**Request body**

```json
{ "email": "jane@example.com", "password": "Str0ng!Pass" }
```

**Response 200** — same shape as register

**Errors:** `400` missing fields, `401` invalid credentials

---

### POST /auth/logout

Invalidates the refresh token server-side. No body required.

**Response 200**

```json
{ "success": true, "data": null }
```

---

### POST /auth/refresh

Exchange a refresh token for new access + refresh tokens.

**Request body**

```json
{ "refreshToken": "eyJ…" }
```

**Response 200**

```json
{
  "success": true,
  "data": {
    "accessToken": "eyJ…",
    "refreshToken": "eyJ…",
    "expiresAt": 1735003600
  }
}
```

**Errors:** `401` invalid or expired refresh token

---

### GET /auth/me

Returns the current user's profile.

**Response 200**

```json
{
  "success": true,
  "data": { "id": "usr_abc", "name": "Jane Smith", "role": "passenger", ... }
}
```

---

## Rides

### POST /rides

Create a new ride request (passenger).

**Request body**

```json
{
  "pickupCoordinates": { "latitude": 30.0444, "longitude": 31.2357 },
  "pickupAddress": "15 Tahrir Square, Cairo",
  "dropoffCoordinates": { "latitude": 30.0500, "longitude": 31.2400 },
  "dropoffAddress": "Cairo Tower, Zamalek",
  "notes": "I need the wheelchair ramp please"
}
```

**Response 201**

```json
{
  "success": true,
  "data": {
    "id": "ride_xyz",
    "status": "requested",
    "requestedAt": "2025-04-25T10:00:00Z",
    "estimatedPickupTime": 8
  }
}
```

---

### GET /rides/pending

Returns the oldest unaccepted ride request (driver use).

**Response 200**

```json
{
  "success": true,
  "data": { /* RideRequest object or null */ }
}
```

---

### PATCH /rides/:id/accept

Driver accepts a ride.

**Response 200** — returns full `Ride` object with driver details attached.

---

### PATCH /rides/:id/decline

Driver declines a ride.

**Response 200**

```json
{ "success": true, "data": null }
```

---

### PATCH /rides/:id/start

Driver marks the ride as started (passenger is on board).

**Response 200** — returns updated `Ride`.

---

### PATCH /rides/:id/complete

Driver marks the ride as completed.

**Response 200** — returns updated `Ride` including fare.

---

### PATCH /rides/:id/cancel

Passenger or driver cancels the ride.

**Request body**

```json
{ "reason": "Passenger requested" }
```

**Response 200** — returns updated `Ride`.

---

### POST /rides/:id/rate

Passenger rates a completed ride.

**Request body**

```json
{ "rating": 5, "comment": "Very smooth and on time!" }
```

**Response 200**

```json
{ "success": true, "data": null }
```

---

### GET /rides/history

Passenger's completed ride history (paginated).

**Query params:** `page` (default 1), `pageSize` (default 20)

**Response 200**

```json
{
  "success": true,
  "data": {
    "items": [ /* Ride[] */ ],
    "total": 42,
    "page": 1,
    "pageSize": 20,
    "hasNextPage": true
  }
}
```

---

### GET /rides/driver-history

Driver's completed ride history. Same pagination as above.

---

## Drivers

### GET /drivers/:id

Get a driver's public profile.

### PATCH /drivers/me/status

Update driver online status.

**Request body**

```json
{ "isOnline": true }
```

---

### PATCH /drivers/me/location

Update driver's current coordinates (sent every few seconds while on duty).

**Request body**

```json
{ "latitude": 30.0555, "longitude": 31.2300 }
```

**Response 200**

```json
{ "success": true, "data": null }
```

---

### GET /drivers/me/earnings

**Query params:** `period` — `today` | `week` | `month`

**Response 200**

```json
{
  "success": true,
  "data": { "total": 350.50, "rides": 12 }
}
```

---

## Passengers

### GET /passengers/:id

Get a passenger's profile.

### PATCH /passengers/:id

Update a passenger's profile (name, phone, accessibilityNeeds, emergencyContact).

---

## Error format

All errors follow this shape:

```json
{
  "success": false,
  "message": "Human-readable error message",
  "code": "VALIDATION_ERROR"
}
```

Common HTTP status codes:

| Code | Meaning |
|---|---|
| 400 | Bad request / validation error |
| 401 | Unauthenticated |
| 403 | Forbidden (wrong role) |
| 404 | Resource not found |
| 409 | Conflict (e.g. email exists) |
| 422 | Unprocessable entity |
| 429 | Rate limited |
| 500 | Internal server error |
