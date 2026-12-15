# RuralFix – Agro MedKnow Nexus: Firebase Authentication & Security Setup Guide

This guide walks through configuring Firebase Authentication, Firestore Security Rules, Firebase Cloud Functions (2nd Gen), Resend Login Email Notifications, App Check, and Role-Based Access Control (RBAC).

---

## 1. Create a Firebase Project

1. Open [Firebase Console](https://console.firebase.google.com/) and create a project (e.g., `ruralfix-nexus`).
2. Upgrade the project to the **Blaze (Pay-as-you-go)** plan (required for Cloud Functions 2nd Gen & external outbound API calls to Resend).

---

## 2. Enable Authentication Providers

In **Firebase Console → Build → Authentication → Sign-in method**:

1. **Email/Password**
   - Enable **Email/Password**.
   - Leave **Email link (passwordless)** disabled unless desired.
2. **Google**
   - Enable **Google**.
   - Select a **Project support email**.
   - Under **Authorized domains**, ensure `localhost` (for development) and your production domain(s) are listed.
3. **Email Templates** (Authentication → Templates)
   - Verify the **Email address verification** and **Password reset** action URLs point to your app domain (e.g. `https://your-domain.com/forgot-password` for reset links if customized).

---

## 3. Register Web App & Configure `frontend/.env.local`

1. Go to **Project Settings → General → Your apps → Web app (`</>`)**.
2. Copy the root `.env.example` to `frontend/.env.local` and add the Firebase config values:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=1234567890
NEXT_PUBLIC_FIREBASE_APP_ID=1:1234567890:web:abcdef
NEXT_PUBLIC_FIREBASE_FUNCTIONS_REGION=asia-south1
```

### Vercel Environment Variables

The `NEXT_PUBLIC_FIREBASE_*` values are embedded into the frontend bundle during `next build`; a local `.env.local` file is never uploaded to Vercel automatically. This repository is an npm-workspaces monorepo: use the **repository root** as Vercel's Root Directory so its root `package.json` and lockfile are used. Its `npm run build` script delegates to `@ruralfix/frontend`; do not change the root to `frontend` unless Vercel has been explicitly configured to install/build this workspace correctly.

In **Vercel → RuralFix project → Settings → Environment Variables**, add the six values above from the Firebase Console Web App configuration. Apply them to **Production** and **Preview**; add **Development** if using `vercel dev`. Keep the values identical to the intended Firebase project and do not add Admin service-account credentials as `NEXT_PUBLIC_*`.

After saving or changing variables, redeploy the Production deployment so Next.js rebuilds the client bundle. If the warning remains, verify the Vercel project's Root Directory and build command point at this repository's Next.js workspace (`npm run build` from the repository root). Do not use `.env.local` as a substitute for Vercel settings.

### Server-Side Firebase Admin SDK Credentials (for Next.js API & Admin Console)
1. Go to **Project Settings → Service accounts → Generate new private key**.
2. Add either the JSON string as `FIREBASE_SERVICE_ACCOUNT_KEY` or the three individual variables to `frontend/.env.local`:
   - `FIREBASE_ADMIN_PROJECT_ID`
   - `FIREBASE_ADMIN_CLIENT_EMAIL`
   - `FIREBASE_ADMIN_PRIVATE_KEY`

> **Security Rule:** Never expose service account keys or `RESEND_API_KEY` in `NEXT_PUBLIC_*` environment variables.

---

## 4. Enable Firestore Database & Deploy Security Rules

1. Go to **Build → Firestore Database → Create database** (Production mode, region `asia-south1`).
2. Install Firebase CLI globally if not installed:
   ```bash
   npm install -g firebase-tools
   firebase login
   cd backend/database
   firebase use --add   # select your Firebase project
   ```
3. Deploy rules and indexes using the Firebase configuration in `backend/database`:
   ```bash
   cd backend/database
   firebase deploy --only firestore:rules,firestore:indexes
   ```

### Firestore Schema Enforced by `firestore.rules`
- `users/{uid}`: `uid`, `fullName`, `email`, `role` (`citizen` | `farmer` | `worker` | `authority` | `admin`), `emailVerified`, `createdAt`, `lastLoginAt`
  - Public registration can ONLY create `citizen` or `farmer` roles.
  - Users cannot self-modify `role`, `uid`, `email`, or `createdAt`.
- `users/{uid}/knownDevices/{deviceHash}`: `deviceHash`, `deviceName`, `browser`, `firstSeenAt`, `lastSeenAt`, `approximateLocation`, `lastIpHash` (client writes denied; written only by Admin SDK in Cloud Functions).
- `loginNotifications/{notificationId}`: `uid`, `loginMethod`, `deviceHash`, `loginTime`, `isNewDevice`, `isNewLocation`, `emailStatus` (client writes denied; written only by Admin SDK in Cloud Functions).

---

## 5. Resend Domain Verification & Cloud Functions Secrets

1. Create an account at [resend.com](https://resend.com/) and verify your sending domain (recommended for production delivery to any user email).
   - For initial testing before DNS verification, Resend's default `onboarding@resend.dev` can send only to your own Resend account email.
2. Create a Resend API Key and store it securely in **Firebase Functions Secrets** (never in `.env.local` frontend vars):
   ```bash
   cd backend/database
   firebase functions:secrets:set RESEND_API_KEY
   ```
3. Optional: Set a custom verified sender address in `functions/.env`:
   ```env
   RESEND_FROM_EMAIL=RuralFix Security <security@yourdomain.com>
   ```

---

## 6. Build & Deploy Cloud Functions (2nd Gen)

```bash
cd backend/database/functions
npm install
npm run build
cd ..
firebase deploy --only functions
```

This deploys two 2nd Gen callable functions in `asia-south1`:
1. **`notifyLoginSecurity`**:
   - Verifies Firebase Auth context (`request.auth`).
   - Fetches authoritative UID & email from Firebase Admin Auth (never accepts recipient email from client input).
   - Hashes the browser's persistent `deviceId` and client IP via SHA-256.
   - Detects new browser/device (`knownDevices/{deviceHash}`) and changed IP/location.
   - Enforces idempotency & per-user rate limiting (max 5 emails per 10 minutes).
   - Sends Resend login email (`RuralFix – New Login Detected` or `RuralFix – Security Alert: New Device Detected`).
   - Records delivery status (`sent`, `failed`, `rate_limited`) in `loginNotifications`.
   - Never blocks valid login if email delivery fails.
2. **`assignUserRole`**:
   - Admin-only callable to provision `worker`, `authority`, or `admin` roles via custom claims + Firestore.

---

## 7. Firebase App Check (Recommended for Production)

1. Go to **Build → App Check → Register** your web app with **reCAPTCHA v3**.
2. Add the site key to `.env.local`:
   ```env
   NEXT_PUBLIC_FIREBASE_RECAPTCHA_SITE_KEY=your_recaptcha_v3_site_key
   ```
3. Once verified, you can enable `enforceAppCheck: true` in `functions/src/index.ts` inside `notifyLoginSecurity` and `assignUserRole`.

---

## 8. Provisioning Your First Admin / Authority / Worker Account

Because public registration strictly restricts signups to `citizen` and `farmer`:
1. Sign up an account normally via `/signup` and verify its email.
2. In **Firebase Console → Firestore Database → `users/{uid}`**, promote that initial bootstrap user's `role` field to `"admin"`.
3. (Recommended) Also set the custom claim `{ role: "admin" }` via Firebase Admin SDK or sign in as that Admin and visit `/admin` to provision `worker`, `authority`, and additional `admin` accounts securely from the Admin RBAC Console.

---

## 9. Verification & Testing Checklist

Run the Next.js application from the repository root (`npm run dev`, or `npm run build && npm run start`) and test:

1. **Email Registration (`/signup`)**: Register as `Citizen` or `Farmer`, verify password strength meter and validation, confirm redirect to `/verify-email` and email arrival.
2. **Email Verification (`/verify-email`)**: Confirm unverified users cannot access `/ruralfix` or `/agro`; click verification link, click **Refresh Status**, and confirm redirect to role dashboard.
3. **Email Login (`/login`)**: Sign in, verify redirect to role dashboard, check `loginNotifications` in Firestore and Resend inbox for `RuralFix – New Login Detected`.
4. **Google Sign-In (`/login` & `/signup`)**: Sign in with Google, confirm session cookie + Firestore `users/{uid}` creation + Resend login notification email.
5. **New Device & Changed Location Alerts**: Clear `ruralfix_device_id_v1` in `localStorage` (or open an incognito window) and sign in again → verify subject `RuralFix – Security Alert: New Device Detected` and `isNewDevice: true` in `loginNotifications`.
6. **Password Reset (`/forgot-password`)**: Request reset email, open reset link (`?oobCode=...`), set new password, and log in with new password.
7. **Duplicate Email & Account Linking**: Attempt duplicate signup (`auth/email-already-in-use` error shown) and test linking Google account from the user profile menu in the Navbar.
8. **Unauthorized Role Access (`/unauthorized`)**: As a `citizen` or `farmer`, navigate to `/ruralfix/authority`, `/ruralfix/worker`, or `/admin` → verify redirect to `/unauthorized` and server API `403` enforcement.
9. **Session Persistence & Logout**: Refresh browser while logged in (session persists via `browserLocalPersistence` + `rf_id_token` cookie); click **Sign Out** → verify redirect to `/login` and blocked access to protected routes.
