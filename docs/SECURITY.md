# Security Model

How Paired protects user data, credentials, and location information.

---

## 1 · Authentication & tokens

### Access tokens

- Short-lived JWT (default: 1 hour)
- Signed with RS256 (asymmetric) on the backend
- Sent as `Authorization: Bearer <token>` header
- **Never** stored in `AsyncStorage` — only in `expo-secure-store`

### Refresh tokens

- Long-lived opaque token (default: 30 days)
- Stored as SHA-256 hash in the database (never plaintext)
- Rotated on every use (refresh token rotation)
- Revoked on logout or detected reuse
- **Never** stored in `AsyncStorage` — only in `expo-secure-store`

### SecureStore

Expo SecureStore uses:
- **iOS**: Keychain Services (AES-256)
- **Android**: Android Keystore System (AES-256-GCM)

Data stored in SecureStore is:
- Encrypted at rest
- Not accessible via ADB backup or file browser
- Scoped to the app — other apps cannot read it

---

## 2 · API security

### HTTPS only

All API communication uses TLS 1.2+. The app rejects plain HTTP requests.

### Token refresh on 401

The Axios interceptor in `services/api.ts` automatically refreshes the access token on `401 Unauthorized` without the user seeing an error. If refresh fails, the user is redirected to the login screen.

```typescript
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    if (error.response?.status === 401 && !originalRequest._retry) {
      // try refresh …
    }
  }
);
```

### Rate limiting

The API server should enforce:
- Login endpoint: max 10 attempts per 10 minutes per IP
- All authenticated endpoints: max 300 requests per minute per user

### Input validation

- All user inputs are trimmed client-side
- Backend validates all fields with a schema validator (e.g. Zod / Joi)
- SQL queries use parameterised statements (no string interpolation)

---

## 3 · Location data

### What is collected

| User type | When | What |
|---|---|---|
| Passenger | During active ride only | Pickup and drop-off coordinates |
| Driver | While on duty | Real-time GPS coordinates |

### Retention

- Location data is stored only during active rides
- Historical location points are deleted after the ride is completed
- Ride summary (pickup/drop-off addresses) is retained for history

### Sharing

- Passenger location is only shared with the assigned driver
- Driver location is shared with assigned passengers and the operations dashboard
- No location data is sold or shared with third parties

---

## 4 · Personally identifiable information (PII)

| Data | Stored | Encrypted at rest | Accessible to |
|---|---|---|---|
| Name | Yes | DB-level | Own user + admin |
| Email | Yes | DB-level | Own user + admin |
| Phone | Yes | DB-level | Driver (during active ride only) |
| Password | Yes (hash only) | bcrypt hash | Nobody |
| Accessibility needs | Yes | DB-level | Own user + driver (during ride) |
| Emergency contact | Yes | DB-level | Own user + operations |
| Ride history | Yes | DB-level | Own user + admin |

---

## 5 · Environment variables & secrets

- Never commit `.env` to version control (`.gitignore` excludes it)
- Production secrets (API keys, DB credentials) are stored in EAS Secrets or CI/CD environment variables
- No sensitive values are stored in `EXPO_PUBLIC_*` variables (these are embedded in the app bundle)

---

## 6 · Dependency security

- `axios@^1.13.5` — patched for SSRF and DoS vulnerabilities
- Run `npm audit` regularly
- GitHub Dependabot alerts are enabled on the repository
- `npm audit fix` is run before each production release

---

## 7 · Responsible disclosure

If you discover a security vulnerability in Paired, please email:

**security@paired.app**

Please include:
- A description of the vulnerability
- Steps to reproduce
- Potential impact

We will acknowledge your report within 48 hours and aim to release a fix within 14 days for critical issues.

**Do not** publicly disclose the issue until we have released a fix.

---

## 8 · Compliance

- **GDPR / Egypt PDPL**: Users can request deletion of their data via the profile screen. The request is processed within 30 days.
- **App Store privacy labels**: Location (precise, background), Contact info (name, email, phone), Identifiers (user ID).
- **Google Play data safety**: Location (precise, background, shared), Personal info (name, email, phone, user IDs).
