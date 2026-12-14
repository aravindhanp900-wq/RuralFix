# RuralFix architecture

## Application boundaries

- **`frontend/`** is the Next.js 15 App Router application. Route pages and layouts live in `frontend/src/app`; existing `/api/*` handlers stay in `frontend/src/app/api`. Shared UI, React context, Firebase clients, application services, utilities, styles, and frontend types have dedicated source folders.
- **`backend/`** contains domain service modules, Firebase Admin/Firestore configuration, and Firebase Cloud Functions. There is currently no standalone Node HTTP server, so no separate backend startup command or API port is configured.
- **`shared/`** contains shared domain types and role-based-access constants.
- **`docs/`** contains architecture and Firebase setup instructions.

## Browser-to-API flow

The browser calls same-origin paths such as `/api/disease`, `/api/chat`, `/api/complaints`, `/api/recommend`, `/api/tts`, and `/api/auth/*`. Next.js Route Handlers process these requests, preserving the existing Next.js runtime, Firebase session cookies, and authorization behavior. No `NEXT_PUBLIC_API_BASE_URL`, proxy, separate server, or CORS configuration is needed.

Plant image assessment runs in the Next.js `/api/disease` Route Handler and uses the server-only `GEMINI_API_KEY`. Image bytes and dimensions are checked and decoded with Sharp; dark, blurry, invalid, and oversized uploads are rejected or marked unsuitable before model inference. The provider must assess leaf status, crop identity, visible disease symptoms, and confidence. Low-confidence, unsupported, or incomplete results abstain; the system never uses a filename/hash-based disease fallback. Generated chemical advice is not surfaced.

The configured crop/disease confidence thresholds are provisional abstention gates, not calibrated probability thresholds. The repository has no trained crop-disease model weights or labeled held-out evaluation dataset. No accuracy, precision, recall, F1-score, or confusion-matrix results are claimed. Before production agricultural use, evaluate the complete pipeline on a representative, independently labeled dataset and calibrate thresholds against measured outcomes. AI results are advisory and require agricultural expert confirmation.

Firebase web configuration uses `NEXT_PUBLIC_FIREBASE_*` values, which are public client configuration. Admin credentials and other private secrets must never use a `NEXT_PUBLIC_` name.

## Firebase Functions

The separately deployed second-generation functions package is `backend/database/functions`. It handles login security notifications and role assignment through Firebase callable functions. Its dependencies and lockfile remain isolated from the Next.js workspace. Configure `RESEND_API_KEY` using Firebase Functions secrets.

## Commands

From the repository root:

```bash
npm install
npm run dev
npm run build
npm run typecheck
npm test
npm run functions:build
```

See [FIREBASE_SETUP.md](FIREBASE_SETUP.md) for Firebase project configuration and deployment.
