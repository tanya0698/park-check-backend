# Park-Check — Technical Guide

This document explains how Park-Check is built, how its two halves (backend API and mobile app) connect, and how to get the whole system running locally. It assumes no prior context beyond general familiarity with Node.js and React Native.

---

## 1. What this project is

Park-Check is a GPS-based smart parking app for Zimbabwe's Harare CBD, built as a diploma final-year project. A driver pins their car's GPS location when they park, gets a live countdown against the city's 60-minute parking limit, and receives a warning notification before time runs out — the goal is to prevent clamping. It also lets drivers check for outstanding parking fines ("arrears") on any plate and includes a simulated ANPR (Automatic Number Plate Recognition) enforcement-scan feature for demo purposes.

## 2. Architecture at a glance

```mermaid
flowchart LR
    subgraph Mobile["mobile/ — Expo React Native app"]
        UI[Screens] --> API[axios API client]
        UI --> Notif[expo-notifications]
        UI --> Map[Leaflet WebView map]
    end

    subgraph Backend["backend/ — Node/Express API"]
        Routes --> Controllers --> Services --> Models --> DB[(MSSQL)]
        Job[node-cron session lifecycle job] --> Models
        Services --> Push[expo-server-sdk push]
        Services --> Mail[nodemailer]
    end

    API -- "HTTP/JSON, JWT bearer token" --> Routes
    Push -. "server-triggered push (ANPR alerts, overstay, expiry warning)" .-> Notif
    Mail -. "password reset code" .-> Email[Driver's inbox]
```

Two independent projects, no monorepo tooling:

- **`backend/`** — a Node/Express REST API talking to a local MSSQL database. Owns all business logic, the database, scheduled jobs, email, and server-triggered push notifications.
- **`mobile/`** — an Expo (React Native) app that talks to the backend over plain HTTP/JSON, and independently handles GPS, the map, and _local_ (client-scheduled) notifications.

They are connected by exactly one thing: `mobile/src/config.ts`'s `API_BASE_URL`, which must point at wherever the backend is reachable (see [§8](#8-environment-variables-reference)).

`backend/` has no git repository of its own — only `mobile/` does (initialized automatically by the Expo scaffolding tool). This is a pre-existing quirk of how the project was set up, not a deliberate choice; if you want backend changes under version control, initialize a git repo there yourself.

---

## 3. Tech stack

| Layer                                | Choice                                                                  | Why                                                                                             |
| ------------------------------------ | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Backend framework                    | Express 4                                                               |
| Database                             | MSSQL (via the `mssql` npm package, raw parameterized SQL — no ORM)     | Same house-style convention                                                                     |
| Validation                           | Joi                                                                     | House style                                                                                     |
| Logging                              | Winston + daily log rotation                                            | House style                                                                                     |
| Auth                                 | Self-issued JWT access tokens + rotating opaque refresh tokens          | Genuinely new — neither reference project had working self-contained auth                       |
| Scheduled jobs                       | `node-cron`                                                             | Expires overdue sessions server-side as a reconciliation backstop                               |
| Email                                | `nodemailer`                                                            | Password reset codes                                                                            |
| Push notifications (server → device) | `expo-server-sdk`                                                       | ANPR alerts, overstay notices                                                                   |
| Mobile framework                     | Expo (React Native 0.86, React 19)                                      | Cross-platform, fast iteration                                                                  |
| Mobile language                      | TypeScript                                                              | Type safety for navigation/API/notification payloads                                            |
| Navigation                           | React Navigation v6 (native-stack + bottom-tabs)                        | Standard for Expo apps                                                                          |
| Server state                         | TanStack Query                                                          | Caching/loading/retry for API calls, simpler than Redux at this scale                           |
| Local/session state                  | React Context (`AuthContext`)                                           | Auth session only; no global state library needed                                               |
| Maps                                 | Leaflet + OpenStreetMap tiles, rendered inside a `react-native-webview` | **Free** — no Google Maps SDK, no API key, no billing account                                   |
| Fonts                                | Manrope (`@expo-google-fonts/manrope`)                                  | App-wide default typeface                                                                       |
| Local GPS notifications              | `expo-notifications` (client-scheduled)                                 | Fires the "10 minutes left" warning even with the app backgrounded, no server round-trip needed |

---

## 4. Repository structure

### `backend/`

```
backend/
  src/
    app.js                  # Express app: middleware, route mounting, error handler
    server.js                # Entry point: connects DB, starts cron job, starts HTTP server
    config/
      env.js                  # Loads & validates all environment variables
      db.js                    # MSSQL connection pool + parameterized query() helper
      mailer.js                 # nodemailer transporter + sendMail()
    database/
      migrate.js                # Numbered-migration runner (idempotent, tracks applied files)
      migrations/                # 001–009, run in order — see §6 for schema
    constants/                  # sessionStatus.js, arrearsStatus.js
    middleware/
      auth.js                    # Verifies JWT access token, sets req.driver
      validate.js                 # Wraps a Joi schema as Express middleware
      errorHandler.js              # Centralized error → HTTP response mapping
      rateLimiters.js               # authLimiter, anprLimiter
      requestLogger.js               # Assigns a request ID, logs method/path/status/duration
    models/                       # One file per table — raw parameterized SQL only
    services/                     # Business logic; the only layer allowed to call multiple models
    controllers/                   # Thin: parse req, call service, shape res
    routes/                         # Express routers, one per resource
    validators/                     # Joi schemas, one per resource
    jobs/
      sessionLifecycle.job.js        # Runs every minute: expires overdue sessions, files overstay fines, pushes a notice
    utils/
      errors.js                       # AppError and subclasses (NotFoundError, UnauthorizedError, etc.)
      logger.js, password.js, jwt.js, resetCode.js, responseFormatter.js
  tests/
    unit/                              # Jest, mocked models — the bulk of the test suite
    integration/                        # Jest + Supertest, hits the real Express app (health check only)
  .env.example                          # Template — copy to .env and fill in
  jest.config.js
  package.json
```

### `mobile/`

```
mobile/
  App.tsx                    # Root: font loading, QueryClientProvider, AuthProvider, NavigationContainer
  app.json                   # Expo config: name, permissions, plugins (location, notifications, dev-client)
  eas.json                   # EAS Build profiles (development/preview/production)
  src/
    api/                      # One file per resource — thin axios wrappers, typed responses
      client.ts                 # axios instance; attaches JWT; auto-refreshes on 401
    auth/
      session.ts                 # Token/driver storage — in-memory cache + optional SecureStore persistence
    context/
      AuthContext.tsx             # React Context wrapping session.ts: register/login/logout, `driver` state
    components/
      GlassBackground.tsx, GlassCard.tsx   # The app's visual design system (see §9)
      Text.tsx, TextInput.tsx               # Wrappers that apply the default font (see §9 for why these exist)
      FormInput.tsx                          # Labeled input field + password show/hide toggle
    navigation/
      RootNavigator.tsx                       # Switches Auth stack vs Main tabs based on auth state
      AuthNavigator.tsx, MainTabs.tsx, GlassTabBar.tsx, *Navigator.tsx (per-tab stacks)
      types.ts                                 # All param-list types for every stack
    screens/
      auth/        # Welcome, Login, Register, ForgotPassword, ResetPassword
      map/          # MapScreen (pin + park), ActiveSessionScreen (countdown)
      arrears/      # Search, Result, Payment (mock), PaymentSuccess
      history/      # MonthlyHistoryScreen
      profile/      # ProfileScreen, VehiclesScreen
      demo/         # SimulateAnprScreen — demo/presentation only, see §7.3
    notifications.ts                           # Local notification scheduling/cancelling, push token registration
    activeNotificationRef.ts                    # In-memory handle to the currently-scheduled local notification
    theme/           # colors.ts (palette, gradient, glass tokens), fonts.ts
    types/            # Shared TS interfaces mirroring backend API shapes
    config.ts          # API_BASE_URL — the one place mobile and backend are wired together
```

---

## 5. How the backend and mobile app connect

1. **Base URL.** `mobile/src/config.ts` exports `API_BASE_URL`, currently a hardcoded LAN IP + port (e.g. `http://192.168.1.203:4006/api/v1`). Everything is local-only by design (no cloud hosting) — see §8 for how to update this when your machine's IP or the backend port changes.
2. **Auth.** Every mobile screen that needs driver-scoped data goes through `src/api/client.ts`, an axios instance that:
   - Attaches `Authorization: Bearer <accessToken>` from `src/auth/session.ts`'s in-memory cache on every request.
   - On a `401`, automatically calls `POST /auth/refresh` once, updates the stored tokens, and retries the original request — the driver never sees a forced logout just because a 15-minute access token expired mid-session.
3. **Public vs. protected routes.** `backend/src/app.js` mounts `/health`, `/config`, `/auth/*`, and `/anpr/simulate-scan` _before_ the JWT auth middleware (no token required); every other route (`/vehicles`, `/sessions`, `/arrears`, `/history`, `/push-tokens`) requires a valid access token.
4. **Shared config, not duplicated.** `GET /config` returns the live `PARKING_SESSION_MINUTES`/`PARKING_WARNING_MINUTES_BEFORE` values straight from the backend's `.env`. `MapScreen` fetches this once per app session instead of hardcoding its own copy — an earlier version *did* hardcode a separate value, which silently drifted out of sync the moment `.env` was changed on the backend alone (a real bug hit during development, not a hypothetical).
5. **Everything is local.** The mobile app, the backend, and the MSSQL database are all expected to run on the same machine/network during development — there is no staging or production deployment.

---

## 6. Database schema

MSSQL, 9 tables, created via the numbered migrations in `backend/src/database/migrations/`. All timestamps are UTC (`GETUTCDATE()`).

| Table                  | Purpose                                                                                       | Key columns                                                                                                                                                   |
| ---------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `drivers`              | Registered app users                                                                          | `email` (unique), `password_hash`, `full_name`, `phone`, `is_active`                                                                                          |
| `refresh_tokens`       | Rotating opaque refresh tokens for JWT auth                                                   | `driver_id` FK, `token_hash` (unique, SHA-256), `expires_at`, `revoked_at`                                                                                    |
| `vehicles`             | Plates a driver has registered                                                                | `driver_id` FK, `plate_number` (unique)                                                                                                                       |
| `parking_sessions`     | A single "pin my car" session                                                                 | `driver_id`/`vehicle_id` FK, `plate_number` (snapshot), `latitude`/`longitude`, `started_at`, `expires_at`, `status` (`active`/`expired`/`ended`), `ended_at`, `warning_sent_at` (nullable — set once the server-side expiry-warning push has been sent, so it isn't re-sent every cron pass) |
| `arrears`              | Outstanding parking debt, tied to a **plate**, not a driver (debt can pre-exist registration) | `plate_number`, `amount`, `reason`, `is_paid`, `paid_at`, `source_session_id` FK (nullable — set when a session's own overstay generated the fine)            |
| `anpr_scan_events`     | Log of simulated ANPR scans                                                                   | `plate_number`, `scanned_at`, `latitude`/`longitude`, `matched_session_id`/`matched_arrears_id` FK (nullable), `simulated` (always `1` today)                 |
| `push_tokens`          | Expo push tokens per driver device                                                            | `driver_id` FK, `expo_push_token` (unique)                                                                                                                    |
| `password_reset_codes` | Short-lived 6-digit codes for the forgot-password flow                                        | `driver_id` FK, `code_hash` (SHA-256), `expires_at`, `used_at`                                                                                                |

**Deliberately not a table:** History. It's computed on read in `history.service.js`/`parkingSessions.model.js` as a flat, unaggregated list of completed sessions (each with its own duration and any arrears it caused) — there is no dedicated history table to keep in sync, and no monthly/per-vehicle summing.

`backend/src/database/migrate.js` is idempotent — it tracks applied filenames in an auto-created `schema_migrations` table and skips anything already run. It also seeds a demo driver (`SEED_DRIVER_EMAIL`/`SEED_DRIVER_PASSWORD` from `.env`) and three demo arrears rows on plates `ABC1234`, `DEF5678`, `DEMO123`, for the presentation script.

---

## 7. Key flows

### 7.1 Auth: register → login → refresh → logout → forgot/reset password

- **Register** (`POST /auth/register`) creates a `drivers` row (bcrypt-hashed password, cost 12) but does **not** log the driver in — the mobile app deliberately shows a success toast and redirects to the Login screen instead of auto-authenticating, so there's a clear success moment.
- **Login** (`POST /auth/login`) issues an access JWT (HS256, 15 min expiry) and an opaque refresh token (random bytes, SHA-256-hashed before being stored in `refresh_tokens`).
- **Remember Me.** The Login screen has a checkbox that changes real behavior, implemented in `mobile/src/auth/session.ts`:
  - Tokens always live in an **in-memory** module-level cache — this is the single source of truth while the app process is alive, regardless of the checkbox.
  - If Remember Me is checked, the same tokens are _also_ written to `expo-secure-store`, so `RootNavigator` can restore the session on a cold app start.
  - If unchecked, nothing is persisted — a cold start (the JS process actually being killed and restarted, not just backgrounding) finds nothing in SecureStore and the driver has to sign in again.
- **Refresh** (`POST /auth/refresh`) rotates the refresh token (the old one is revoked, a new pair issued) — called automatically by the mobile app's axios interceptor on a 401, never manually by the user.
- **Logout** (`POST /auth/logout`) revokes the current refresh token server-side; the mobile app also clears its local session regardless of whether the server call succeeds.
- **Forgot/Reset Password**: `POST /auth/forgot-password` emails a 6-digit code (not a clickable link — a mobile app can't easily follow a deep link the way a browser follows a URL) if the email is registered, but **always returns the same generic response either way**, so the endpoint can't be used to enumerate registered emails. `POST /auth/reset-password` validates the code, updates the password, and — importantly — revokes _every_ existing refresh token for that driver, forcing all other logged-in devices/sessions to sign in again with the new password.

### 7.2 Parking session lifecycle

1. Mobile: driver taps **Park Here** on `MapScreen` → `POST /sessions` with GPS coords + `vehicleId`. Backend rejects this if the driver already has an active session (`ConflictError`).
2. Backend computes `expires_at = now + PARKING_SESSION_MINUTES` (default 60) and returns the created session.
3. `ActiveSessionScreen` shows a live countdown computed client-side from the server's `expires_at` — not a locally-started timer, so it stays correct even if the app was backgrounded.
4. **The "time almost up" warning is sent two independent ways, deliberately redundant:**
   - **Local** (`mobile/src/notifications.ts`, `expo-notifications`, no server round-trip): scheduled the moment the session starts, to fire `PARKING_WARNING_MINUTES_BEFORE` minutes before `expires_at`. If the session is shorter than the warning window (e.g. a short test session), it's clamped to fire a few seconds after start instead of being silently skipped. **This path depends on the OS granting the app permission to schedule exact alarms** (Android 12+, `SCHEDULE_EXACT_ALARM` — a "special access" permission the user must manually enable in Settings, there's no runtime popup for it), *and* on the app actually running inside the custom EAS development build rather than Expo Go (Expo Go has its own fixed manifest that a project's `app.json` permissions can never reach, so it's permanently stuck on an inexact alarm regardless of configuration). Without exact scheduling, Android is free to defer the alarm arbitrarily for battery savings — observed in practice during development, up to and including firing after the session had already fully expired.
   - **Push, server-triggered** (`backend/src/jobs/sessionLifecycle.job.js`, `expo-server-sdk`): the same cron pass described below also checks for active sessions that have entered the warning window and haven't already had a warning sent (`parking_sessions.warning_sent_at IS NULL`), sends a push, and marks it sent. This doesn't depend on any device-side alarm permission at all — it's driven by the server's own clock and delivered via Expo's push service (FCM). It still depends on the OS actually displaying the notification (blocked by Do Not Disturb, a denied notification permission, or — critically — **unavailable in Expo Go on Android from Expo SDK 53 onward**, remote push requires the real development build same as the exact-alarm permission does). Sent with `priority: 'high'` (`pushNotifications.service.js`) — Android otherwise treats an Expo push as normal priority, which per Expo's own docs "won't open network connections on sleeping devices and their delivery may be delayed to conserve battery," which was observed as effectively-late delivery even though the server sent it on schedule.
   - The push warning window is bounded on both sides: `findSessionsNeedingWarning` only matches sessions with between `PARKING_WARNING_MINUTES_BEFORE` and `PARKING_WARNING_MINUTES_BEFORE + 1` minutes remaining, not "any time from the threshold down to expiry." Since the cron polls once a minute, an open-ended window risked the notification landing anywhere in that span, including seconds before expiry in the worst case — the bounded window guarantees at least the configured warning time is still left on the clock when it fires.
5. **Either**: the driver taps **End Session** (`POST /sessions/:id/end`, cancels the local notification), **or** they don't, and the same lifecycle cron job finds it past `expires_at`, marks it `expired`, inserts a standard overstay fine into `arrears`, and sends a push notification about the fine.
6. `ActiveSessionScreen` polls `GET /sessions/active` every 5 seconds (not just once on mount) specifically so it notices when the cron job expires the session server-side — without this, the screen would keep showing a stale cached "active" session past its real expiry, with no way to detect the mismatch. Once the poll returns nothing, the screen auto-navigates back to `MapHome`, which is also what makes it safe to start a new session. `handleEndSession` additionally treats a `409` response (backend says "not active" — the cron beat the tap) as an acceptable outcome rather than an error, since the driver's goal (get out of this session) is met either way.

### 7.3 Simulated ANPR scan

`SimulateAnprScreen` (the "Demo" tab) stands in for a real ANPR enforcement vehicle — there is no physical scanning hardware. It calls `POST /anpr/simulate-scan { plateNumber, latitude, longitude }` (unauthenticated — this represents an external actor, not a signed-in driver), which:

1. Logs an `anpr_scan_events` row.
2. Checks the plate against unpaid `arrears` and any overstayed active `parking_sessions`.
3. If either matches, sends a push notification to whoever owns that plate (looked up via `push_tokens` → `vehicles`).

This is presentation tooling for the diploma demo, not something a real driver would see in a shipped app — see the User Guide's note on this.

### 7.4 History

No dedicated table (see §6), and deliberately **not aggregated**. `GET /history/sessions` returns one row per completed session (`status IN ('ended', 'expired')`), each carrying its own `minutesParked` (`DATEDIFF` between `started_at` and `ended_at`/`expires_at`) and `amountPaid` (a `LEFT JOIN` against `arrears.source_session_id`, so a per-session overstay fine shows next to the session that caused it). The mobile screen groups these rows by `plateNumber` purely for display — a car and its individual sessions, never summed into a monthly or per-vehicle total.

---

## 8. Environment variables reference

### Backend (`backend/.env` — copy from `.env.example`)

| Variable                                                                               | Default                               | Notes                                                                                                       |
| -------------------------------------------------------------------------------------- | ------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `PORT`                                                                                 | `4006`                                |                                                                                                             |
| `NODE_ENV`                                                                             | `development`                         |                                                                                                             |
| `DB_SERVER`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`                            | — (all required)                      | Local SQL Server connection. See §10 for a real gotcha around named instances/dynamic ports.                |
| `JWT_SECRET`                                                                           | — (required)                          | Generate a long random string; never commit a real one                                                      |
| `JWT_ACCESS_EXPIRES_IN`                                                                | `15m`                                 |                                                                                                             |
| `REFRESH_TOKEN_EXPIRES_DAYS`                                                           | `30`                                  |                                                                                                             |
| `PARKING_SESSION_MINUTES`                                                              | `60`                                  | Lower this temporarily for faster manual testing. Mobile picks this up live via `GET /config` — no mobile-side copy to keep in sync. |
| `PARKING_WARNING_MINUTES_BEFORE`                                                       | `10`                                  | Same as above, served live via `GET /config`. Must be less than `PARKING_SESSION_MINUTES` or the mobile app clamps the warning to fire almost immediately |
| `EMAIL_HOST`/`EMAIL_PORT`/`EMAIL_SECURE`/`EMAIL_USERNAME`/`EMAIL_PASSWORD`/`MAIL_FROM` | Mailtrap sandbox host, no credentials | **Emails will fail to send until you provide real credentials** — see §10                                   |
| `PASSWORD_RESET_CODE_EXPIRES_MINUTES`                                                  | `15`                                  |                                                                                                             |
| `FRONTEND_URL`                                                                         | `http://localhost:8081`               | CORS allow-list entry for the mobile dev server                                                             |
| `SEED_DRIVER_EMAIL`/`SEED_DRIVER_PASSWORD`                                             | `demo@parkcheck.local` / `Demo@12345` | Created by `npm run migrate`                                                                                |

### Mobile (`mobile/src/config.ts`)

| Constant       | Notes                                                                                                                                                                                                                                                                                                                         |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `API_BASE_URL` | Hardcoded, not an env var. Must point at your machine's LAN IP (not `localhost`/`10.0.2.2` unless you're specifically on the Android emulator) and the backend's port. **Update this any time your machine's IP changes** (different Wi-Fi, DHCP renewal) — this is the single most common "why isn't the app working" cause. |

---

## 9. Design system notes

- **Colors/typography** live in `mobile/src/theme/colors.ts` and `fonts.ts` — a blue accent (`#3D6BFF`), a soft blue gradient background (`GlassBackground`), and Manrope as the app-wide font.
- **`GlassCard`** is the translucent "frosted glass" card used everywhere instead of a flat white panel. It deliberately does **not** use `expo-blur`'s `BlurView` (unreliable pre-Android-12 — falls back to an ugly flat grey scrim) and does **not** set `elevation` (Android's elevation shadow assumes an opaque view; on a translucent background it renders as a solid grey rectangle instead of a soft shadow). The glass look comes purely from low-opacity color + a light border highlight.
- **`Text`/`TextInput`** in `src/components/` are drop-in replacements for React Native's own components. They exist because **React 19 removed `defaultProps` support for function components**, and RN's `Text`/`TextInput` are function components — an earlier attempt to set a global default font via `Text.defaultProps` in `App.tsx` was a silent no-op. Every screen imports `Text`/`TextInput` from `src/components/` instead of `react-native` directly.
- **Map marker**: a hand-built SVG teardrop pin (blue, matching the accent color) rendered inside the Leaflet HTML in `screens/map/mapHtml.ts` — not a native map marker, since the whole map is a web view.
- **Harare CBD fallback**: `MapScreen` centers on Harare CBD coordinates immediately on load (rather than a blank/loading state), then swaps in the driver's precise GPS fix once it resolves.

---

## 10. Setup & running everything locally

### Prerequisites

- Node.js (LTS) and npm
- A local SQL Server instance (SQL Server Express is fine) — reachable and with a login you have credentials for
- An Android device or emulator, plus a free Expo account (for EAS builds)
- (Optional, for real password-reset emails) An SMTP provider — Mailtrap's free sandbox is a good starting point

### 10.1 Backend

```bash
cd backend
npm install
cp .env.example .env    # then edit .env — see the gotcha below before running this
npm run migrate          # creates all 8 tables + seeds demo driver/arrears
npm run dev               # nodemon src/server.js — auto-restarts on file changes
```

**Real gotcha to know about**: if SQL Server Express is installed as a **named instance** (e.g. `SQLEXPRESS`, the default for Express edition), it does _not_ listen on the standard port 1433 — it uses a dynamic port, and `DB_SERVER=<hostname>` alone won't connect. Two ways to find the right values:

```powershell
# Confirm it's a named instance:
Get-Service | Where-Object { $_.Name -like "*SQL*" }

# Find the actual port it's listening on:
Get-NetTCPConnection -State Listen | Where-Object { $_.OwningProcess -in (Get-Process -Name sqlservr).Id } | Select-Object LocalPort
```

Then set `DB_SERVER=localhost` and `DB_PORT=<that port>` in `.env`. (Alternatively, enable the SQL Server Browser service and use `DB_SERVER=localhost\SQLEXPRESS`, omitting the port — the simpler fixed-port approach above is what this project's own `.env` actually uses.)

Also confirm the SQL login you're using is enabled with mixed-mode (SQL Server + Windows) authentication turned on — a fresh install sometimes has `sa` disabled by default; either enable it or use a different SQL login that already has access to the target database.

Verify it's running: `curl http://localhost:4006/api/v1/health` should return `{"status":"ok"}`.

### 10.2 Mobile

```bash
cd mobile
npm install
```

Edit `src/config.ts`'s `API_BASE_URL` to your machine's LAN IP and the backend's port (find your IP with `ipconfig` on Windows — look for the Wi-Fi adapter's IPv4 address).

**This app cannot run in the public Expo Go app** — it needs a custom EAS development build, both because Expo Go is locked to whatever SDK version it currently ships (this project tracks the latest SDK, which is usually ahead of what Expo Go supports) and because Expo Go doesn't support the server-triggered push notifications the ANPR-alert feature needs.

```bash
npx eas login                                              # one-time, free Expo account
npx eas build --profile development --platform android      # ~10-20 min cloud build
# install the resulting APK on your device, then:
npx expo start --dev-client
```

Open the project from the installed dev-client app (not Expo Go) and scan the QR code / use the same-network connection.

**If you add any package with native code** (anything beyond pure JS/TS — `expo-*` packages, native modules) after the dev client is built, you must rebuild it (`eas build ... --clear-cache` if you also changed dependencies): the new native module isn't compiled into the already-installed client. Pure JS/TS changes hot-reload instantly with no rebuild.

**Reinstalling after a rebuild — uninstall first.** `app.json`/`eas.json` don't set an explicit Android `versionCode`, so it stays `1` across every build. Android's installer can silently no-op an "update" install when the incoming APK's version code isn't strictly greater than what's already on the device — installing a fresh build over the existing app can appear to succeed while actually changing nothing. Always fully uninstall Park-Check from the device before installing a new build, rather than installing over the old one.

**Enabling the local warning notification's exact-alarm permission.** After installing (or reinstalling) the dev client, Android 12+ requires manually granting the `SCHEDULE_EXACT_ALARM` "special access" permission — there's no runtime popup for it. Go to **Settings → Apps → Park-Check → Alarms & reminders** and turn it on (or use the shortcut on the Profile screen, which deep-links there via `Linking.openSettings()`). Without this, the OS silently downgrades the locally-scheduled warning to an inexact alarm that can be arbitrarily delayed — see §7.2 and §12.

#### Setting up push notifications (FCM v1 credentials)

Server-triggered push (the reliable half of the "time almost up" warning, and the ANPR-alert push) goes through Expo's push service, which for Android requires the project to have Firebase Cloud Messaging v1 credentials configured — **without this, `expo-server-sdk` sends still report success at the ticket level, but nothing ever reaches a real device.** This bit development time to track down (see the retrospective note in §12) — the request is accepted by Expo without complaint, since accepting it doesn't require valid FCM credentials, only actually handing it to Google's FCM v1 API does.

1. **Firebase Console** (console.firebase.google.com): create a project (or use an existing one), then add an **Android app** to it with package name `com.parkcheck.mobile` (must match `mobile/app.json`'s `android.package` exactly).
2. Download that Android app's **`google-services.json`** and place it at `mobile/google-services.json`. Reference it in `app.json`:

   ```json
   "android": { "googleServicesFile": "./google-services.json" }
   ```

3. In Firebase Console, go to **Project settings → Service accounts → Generate New Private Key** — this downloads a _separate_ JSON file (the service account key, distinct from `google-services.json`). Keep it out of version control.
4. Upload it to EAS — this step is a fully interactive terminal wizard and can't be scripted or run non-interactively:

   ```bash
   npx eas credentials
   ```

   Then: `Android` → `Google Service Account` → `Manage your Google Service Account Key for Push Notifications (FCM V1)` → `Set up a Google Service Account Key for Push Notifications (FCM V1)` → `Upload a new service account key`, pointing it at the file from step 3.
5. Rebuild (`eas build --profile development --platform android`) — `googleServicesFile` is a native config change, so the already-installed dev client won't pick it up without a fresh build + reinstall (see the uninstall-first gotcha above).

You can check whether this is already configured for the project at any time with `npx eas credentials --platform android` (interactive) — look for "Push Notifications (FCM V1)" and whether a Google Service Account is assigned.

### 10.3 Running both together

1. Start the backend (`npm run dev` in `backend/`) and confirm `/health` responds.
2. Make sure your phone/emulator and your dev machine are on the same Wi-Fi network.
3. Start the mobile dev server (`npx expo start --dev-client` in `mobile/`) and open the app via the installed dev client.
4. Demo script: register → log in → add a vehicle → pin your location → watch the countdown → (optionally shorten `PARKING_SESSION_MINUTES` first) receive the warning notification → open the Demo tab and simulate an ANPR scan against your own plate → confirm the push alert arrives → search/pay arrears → check History shows the completed session.

---

## 11. Testing

- **Backend**: `cd backend && npm test` — Jest, mostly unit tests with mocked models (no live DB needed to run them), plus one integration test hitting the real Express app's `/health` route. 30 tests as of this writing, covering JWT/password utilities, the ANPR matching logic, the monthly history merge logic, the forgot/reset-password flow, and the session lifecycle job's warning/expiry behavior.
- **Mobile**: no runtime test suite — verification is `npx tsc --noEmit` (zero TypeScript errors is the bar used throughout development) plus manual device testing. There is no Jest/Detox setup for the mobile app.

---

## 12. Known limitations & deliberate tradeoffs

These were explicit scope decisions for a diploma project demo, not oversights:

- **Mock payment**: `POST /arrears/:id/pay-mock` just flips `is_paid` — no real payment gateway is integrated.
- **Simulated ANPR**: no physical scanning hardware; the "Demo" tab is a stand-in for a presentation.
- **No production hosting**: backend, database, and mobile dev server are all expected to run locally on one machine/network. There is no staging/production deployment story.
- **Email requires setup**: password reset codes are generated and stored correctly even without real SMTP credentials configured, but the actual email send will fail (logged server-side, not surfaced to the user) until you provide real credentials.
- **Android-only**: no iOS build has been configured (avoids the Apple Developer Program fee for a student project).
- **The server-triggered expiry warning needs a registered push token, connectivity, and FCM v1 credentials configured for the project**: it goes through Expo's push service, so the device must have completed push-token registration (`POST /push-tokens`, happens automatically once notification permission is granted) and have an internet connection at warning time — unlike the local-scheduled alarm, which can fire offline. It also needs FCM v1 credentials uploaded via `eas credentials` (see §10.2) — **without them, `expo-server-sdk` still reports a successful send at the ticket level, with no error anywhere, while nothing actually reaches a device.** This was discovered the hard way during development: the cron job, the bounded warning-window query, and the push send call were all confirmed correct end-to-end via direct log inspection, yet nothing arrived on a real phone, until checking `eas credentials` showed no Google Service Account was ever assigned for FCM V1. Once genuinely configured, delivery is far more reliable in aggregate than depending on the local alarm alone.
- **`backend/` has no git history**: only `mobile/` is under version control (an artifact of how the mobile project was scaffolded with `create-expo-app`, which auto-initializes git). If you want backend changes tracked, run `git init` there.
