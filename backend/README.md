# RuralFix backend

This folder contains domain services, Firebase Admin/Firestore configuration, and Firebase Cloud Functions. The current application does **not** contain a standalone HTTP API server: its `/api/*` endpoints remain Next.js Route Handlers in `frontend/src/app/api`, preserving the existing authentication, cookies, and request behavior. Do not start a separate backend process for this project.

## Firebase Cloud Functions

Functions are maintained as an isolated npm package under `database/functions`:

```bash
cd backend/database/functions
npm install
npm run build
```

Deploy from the Firebase configuration directory after configuring Firebase CLI:

```bash
cd backend/database
firebase deploy --only functions
```

From the repository root, `npm run functions:build` runs the functions TypeScript build. Deployment secrets such as `RESEND_API_KEY` belong in Firebase Functions secrets, not frontend environment variables.
