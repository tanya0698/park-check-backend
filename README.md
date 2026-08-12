# Park-Check

A GPS-driven smart parking app for Harare's CBD — pin your car, get a live countdown against the 60-minute parking limit, receive a warning before time runs out, and check/clear parking fines on any plate. Built as a diploma final-year software engineering project (TCFL/TelOne Centre for Learning).

## Repository layout

```
park-check/
  backend/   ← Node/Express API + MSSQL database
  mobile/    ← Expo (React Native + TypeScript) Android app
  docs/      ← Documentation (this is the index)
```

## Documentation

| Guide | For | Covers |
|---|---|---|
| [`docs/USER_GUIDE.md`](docs/USER_GUIDE.md) | Anyone using the app | Signing up, parking your car, checking arrears, everyday usage |
| [`docs/TECHNICAL_GUIDE.md`](docs/TECHNICAL_GUIDE.md) | Developers/maintainers | Architecture, database schema, API reference, key flows, environment setup, **how to run everything locally** |

## Quick start

See [`docs/TECHNICAL_GUIDE.md` §10](docs/TECHNICAL_GUIDE.md#10-setup--running-everything-locally) for full setup instructions (local SQL Server config, EAS dev-client build, etc.). In short:

```bash
# Backend
cd backend
npm install
cp .env.example .env   # edit with your local SQL Server credentials
npm run migrate
npm run dev

# Mobile (separate terminal)
cd mobile
npm install
# edit src/config.ts API_BASE_URL to your machine's LAN IP + backend port
npx eas build --profile development --platform android   # first time only
npx expo start --dev-client
```

## Status

Functional end-to-end: registration/auth (with Remember Me and email-based password reset), GPS parking sessions with local + server-triggered push notifications, arrears search with a mock payment flow, monthly history, and a simulated ANPR scan for demo purposes. Payment and ANPR are intentionally mocked/simulated for this diploma project — see [`docs/TECHNICAL_GUIDE.md` §12](docs/TECHNICAL_GUIDE.md#12-known-limitations--deliberate-tradeoffs) for the full list of deliberate scope tradeoffs.
