# RuralFix – Agro MedKnow Nexus

RuralFix is a bilingual (Tamil and English) rural services platform built with Next.js 15, React 19, Firebase, and TypeScript. It includes citizen, authority, worker, farmer, and admin experiences; grievance reporting and tracking; crop disease diagnosis; mandi prices; crop recommendations; government schemes; GIS maps; voice assistance; and an AI chatbot.

## Project layout

```text
frontend/                 Next.js application and same-origin API Route Handlers
  public/                 Static assets
  src/app/                Pages, layouts, and /api/* Route Handlers
  src/components/         Shared UI
  src/context/            Application and authentication state
  src/services/           Firebase clients and application services
  src/styles/             Global styles
  src/types/              Frontend types
  src/utils/              Seed/demo data, translations, and map data
backend/                  Domain services, Firebase Admin, and Cloud Functions
  database/functions/     Deployable Firebase Functions package
shared/                   Shared domain types and RBAC constants
docs/                     Architecture and Firebase setup
```

## Run the application

Requires Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000). To build and serve production output:

```bash
npm run build
npm run start
```

Run focused disease-pipeline tests with `npm test`.

## Voice assistant

The navbar provides bilingual voice assistant and navigation controls. Recognition uses the browser Web Speech API; speech output uses the browser's available `speechSynthesis` voices. No cloud TTS provider or paid voice key is configured, so voice quality and female-voice availability depend on the browser and operating system. Microphone use requires permission and HTTPS (localhost is also allowed). The assistant calls the existing same-origin AgroBot API, which is deterministic and does not provide live AI, weather, or mandi feeds. Dashboard briefings only use complaint and farmer-profile records available in app state and warn that live weather/market values are unavailable. See [frontend/README.md](frontend/README.md#voice-features).

## Environment configuration

Copy `.env.example` to `frontend/.env.local`. Set the Firebase web configuration for authentication and Firestore-backed features. Set `GEMINI_API_KEY` for server-side Gemini image assessment. The disease endpoint abstains when the provider is unavailable; it does not fall back to local/sample predictions. Never put private credentials in `NEXT_PUBLIC_*` variables or commit `.env.local`.

The disease workflow validates image format, dimensions, brightness, and blur before asking Gemini to assess leaf status, crop, visible symptoms, and confidence. Its configurable confidence thresholds are provisional gates, not calibrated accuracy guarantees. No labeled held-out evaluation dataset or trained in-house model is included, so RuralFix currently has no measured accuracy, precision, recall, F1-score, or confusion matrix. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for limitations and test commands.

Cloud Functions secrets are configured separately with Firebase CLI, for example:

```bash
cd backend/database
firebase functions:secrets:set RESEND_API_KEY
```

## API architecture

The browser calls same-origin `/api/*` endpoints handled by Next.js Route Handlers in `frontend/src/app/api`. This preserves existing session-cookie and authentication behavior and requires no separate API process, API base URL, or CORS setup. Firebase Cloud Functions are deployed separately for login notifications and role administration. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/FIREBASE_SETUP.md](docs/FIREBASE_SETUP.md).
