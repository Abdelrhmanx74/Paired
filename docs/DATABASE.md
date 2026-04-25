# Database Schema

Paired uses **PostgreSQL** with the **PostGIS** extension for geospatial ride matching.

---

## Entity relationship diagram

```
users ──────┬── passengers
            └── drivers ──── vehicles

rides ──────┬── (passenger) ──▶ users
            ├── (driver)    ──▶ users
            ├── pickup_location
            ├── dropoff_location
            └── ride_ratings

push_tokens ──▶ users
```

---

## Tables

### users

```sql
CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          VARCHAR(120)  NOT NULL,
  email         VARCHAR(255)  NOT NULL UNIQUE,
  phone         VARCHAR(20)   NOT NULL,
  password_hash VARCHAR(255)  NOT NULL,
  role          VARCHAR(20)   NOT NULL CHECK (role IN ('passenger', 'driver', 'admin')),
  avatar_url    TEXT,
  is_verified   BOOLEAN       NOT NULL DEFAULT false,
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role  ON users(role);
```

---

### passengers

```sql
CREATE TABLE passengers (
  user_id              UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  accessibility_needs  TEXT[]        NOT NULL DEFAULT '{}',
  emergency_name       VARCHAR(120),
  emergency_phone      VARCHAR(20),
  emergency_relation   VARCHAR(80),
  home_address         TEXT,
  home_lat             DOUBLE PRECISION,
  home_lng             DOUBLE PRECISION,
  rating               NUMERIC(3,2) NOT NULL DEFAULT 5.00,
  total_rides          INTEGER      NOT NULL DEFAULT 0
);
```

---

### drivers

```sql
CREATE TABLE drivers (
  user_id        UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  license_number VARCHAR(40)  NOT NULL,
  vehicle_id     UUID,
  status         VARCHAR(20)  NOT NULL DEFAULT 'offline'
                   CHECK (status IN ('available','busy','offline','in_ride')),
  is_on_duty     BOOLEAN      NOT NULL DEFAULT false,
  current_lat    DOUBLE PRECISION,
  current_lng    DOUBLE PRECISION,
  location       GEOGRAPHY(POINT, 4326),  -- PostGIS point for geo queries
  last_seen_at   TIMESTAMPTZ,
  rating         NUMERIC(3,2) NOT NULL DEFAULT 5.00,
  total_rides    INTEGER      NOT NULL DEFAULT 0
);

-- GiST index for fast "find drivers within N km" queries
CREATE INDEX idx_drivers_location ON drivers USING GIST(location);
```

---

### vehicles

```sql
CREATE TABLE vehicles (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id             UUID NOT NULL REFERENCES drivers(user_id),
  make                  VARCHAR(60) NOT NULL,
  model                 VARCHAR(60) NOT NULL,
  year                  SMALLINT    NOT NULL,
  plate                 VARCHAR(20) NOT NULL UNIQUE,
  color                 VARCHAR(30),
  capacity              SMALLINT    NOT NULL DEFAULT 8,
  accessibility_features TEXT[]     NOT NULL DEFAULT '{}',
  is_active             BOOLEAN     NOT NULL DEFAULT true,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_vehicles_driver ON vehicles(driver_id);
```

---

### rides

```sql
CREATE TABLE rides (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  passenger_id         UUID NOT NULL REFERENCES users(id),
  driver_id            UUID REFERENCES users(id),

  pickup_address       TEXT NOT NULL,
  pickup_lat           DOUBLE PRECISION NOT NULL,
  pickup_lng           DOUBLE PRECISION NOT NULL,
  pickup_location      GEOGRAPHY(POINT, 4326),

  dropoff_address      TEXT NOT NULL,
  dropoff_lat          DOUBLE PRECISION NOT NULL,
  dropoff_lng          DOUBLE PRECISION NOT NULL,
  dropoff_location     GEOGRAPHY(POINT, 4326),

  accessibility_needs  TEXT[]       NOT NULL DEFAULT '{}',
  notes                TEXT,

  status               VARCHAR(30)  NOT NULL DEFAULT 'requested'
    CHECK (status IN (
      'requested','accepted','driver_en_route',
      'arrived','in_progress','completed','cancelled','no_drivers'
    )),

  estimated_pickup_min SMALLINT,
  fare                 NUMERIC(10,2),
  distance_km          NUMERIC(6,2),
  duration_min         SMALLINT,
  cancellation_reason  TEXT,

  requested_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  accepted_at          TIMESTAMPTZ,
  started_at           TIMESTAMPTZ,
  completed_at         TIMESTAMPTZ,
  cancelled_at         TIMESTAMPTZ
);

CREATE INDEX idx_rides_passenger ON rides(passenger_id);
CREATE INDEX idx_rides_driver    ON rides(driver_id);
CREATE INDEX idx_rides_status    ON rides(status);
CREATE INDEX idx_rides_requested ON rides(requested_at DESC);
CREATE INDEX idx_rides_pickup    ON rides USING GIST(pickup_location);
```

---

### ride_ratings

```sql
CREATE TABLE ride_ratings (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ride_id    UUID NOT NULL UNIQUE REFERENCES rides(id),
  rater_id   UUID NOT NULL REFERENCES users(id),
  rating     SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment    TEXT,
  rated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

---

### push_tokens

```sql
CREATE TABLE push_tokens (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token      TEXT NOT NULL UNIQUE,
  platform   VARCHAR(10) CHECK (platform IN ('ios','android','web')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_push_tokens_user ON push_tokens(user_id);
```

---

### refresh_tokens

```sql
CREATE TABLE refresh_tokens (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID    NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  TEXT    NOT NULL UNIQUE,  -- store SHA-256 hash, never plaintext
  expires_at  TIMESTAMPTZ NOT NULL,
  revoked     BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_refresh_tokens_user    ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_expires ON refresh_tokens(expires_at);
```

---

## Geospatial queries

### Find nearby available drivers

```sql
SELECT
  d.user_id,
  u.name,
  v.accessibility_features,
  ST_Distance(d.location, ST_MakePoint($lng, $lat)::geography) AS distance_m
FROM drivers d
JOIN users u ON u.id = d.user_id
LEFT JOIN vehicles v ON v.driver_id = d.user_id AND v.is_active = true
WHERE
  d.is_on_duty = true
  AND d.status = 'available'
  AND ST_DWithin(d.location, ST_MakePoint($lng, $lat)::geography, 5000) -- 5 km
ORDER BY distance_m ASC
LIMIT 10;
```

### Update driver location (efficient)

```sql
UPDATE drivers
SET
  current_lat  = $lat,
  current_lng  = $lng,
  location     = ST_MakePoint($lng, $lat)::geography,
  last_seen_at = now()
WHERE user_id = $driver_id;
```

---

## Migrations

Use a migration tool such as [Flyway](https://flywaydb.org/) or [node-pg-migrate](https://github.com/salsita/node-pg-migrate).

Migration files should be stored in `backend/migrations/` and follow the naming convention:

```
V001__create_users.sql
V002__create_passengers_drivers.sql
V003__create_vehicles.sql
V004__create_rides.sql
V005__create_ratings_tokens.sql
```

---

## Seeding (development)

A seed script in `backend/seeds/` should create:
- 2 passenger accounts
- 2 driver accounts with vehicles
- 5 completed rides with ratings
