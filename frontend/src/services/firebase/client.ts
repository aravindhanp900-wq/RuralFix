'use client';

import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import {
  getAuth,
  Auth,
  browserLocalPersistence,
  setPersistence,
} from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getFunctions, Functions } from 'firebase/functions';
import { initializeAppCheck, ReCaptchaV3Provider, AppCheck } from 'firebase/app-check';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || '',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || '',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || '',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '',
};

const firebaseEnvironmentValues = [
  ['NEXT_PUBLIC_FIREBASE_API_KEY', firebaseConfig.apiKey],
  ['NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN', firebaseConfig.authDomain],
  ['NEXT_PUBLIC_FIREBASE_PROJECT_ID', firebaseConfig.projectId],
  ['NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET', firebaseConfig.storageBucket],
  ['NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID', firebaseConfig.messagingSenderId],
  ['NEXT_PUBLIC_FIREBASE_APP_ID', firebaseConfig.appId],
] as const;

export const missingFirebaseConfigVariables = firebaseEnvironmentValues
  .filter(([, value]) => !value.trim())
  .map(([name]) => name);

export const isFirebaseConfigured = missingFirebaseConfigVariables.length === 0;

let firebaseInitializationFailed = false;

export function getFirebaseConfigurationErrorMessage(): string {
  if (missingFirebaseConfigVariables.length > 0) {
    return `Firebase is not configured. Missing environment variables: ${missingFirebaseConfigVariables.join(', ')}.`;
  }
  if (firebaseInitializationFailed) {
    return 'Firebase could not initialize. Verify the Firebase Web App configuration and rebuild the deployment. Configuration values are not logged.';
  }
  return 'Firebase Authentication is unavailable. Verify the Firebase Web App configuration.';
}

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;
let functionsInstance: Functions | null = null;
let appCheckInitialized = false;

export function getFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseConfigured) return null;
  if (!appInstance) {
    try {
      appInstance =
        getApps().find((app) => app.name === '[DEFAULT]') || initializeApp(firebaseConfig);
    } catch {
      firebaseInitializationFailed = true;
      console.error('Firebase app initialization failed. Verify the Firebase Web App configuration; values were not logged.');
      return null;
    }
  }
  return appInstance;
}

export function initFirebaseAppCheck(): AppCheck | null {
  if (typeof window === 'undefined' || appCheckInitialized) return null;
  const app = getFirebaseApp();
  const siteKey = process.env.NEXT_PUBLIC_FIREBASE_RECAPTCHA_SITE_KEY;
  if (!app || !siteKey) return null;

  try {
    appCheckInitialized = true;
    return initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(siteKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch (err) {
    console.warn('Firebase App Check initialization skipped:', err);
    return null;
  }
}

export function getFirebaseAuth(): Auth | null {
  const app = getFirebaseApp();
  if (!app) return null;

  if (!authInstance) {
    try {
      authInstance = getAuth(app);
    } catch {
      firebaseInitializationFailed = true;
      console.error('Firebase Authentication initialization failed. Verify the Firebase Web App configuration; values were not logged.');
      return null;
    }
    if (typeof window !== 'undefined') {
      setPersistence(authInstance, browserLocalPersistence).catch((err) => {
        console.warn('Auth persistence setup warning:', err);
      });
      initFirebaseAppCheck();
    }
  }
  return authInstance;
}

export function getFirebaseDb(): Firestore | null {
  const app = getFirebaseApp();
  if (!app) return null;
  if (!dbInstance) {
    dbInstance = getFirestore(app);
  }
  return dbInstance;
}

export function getFirebaseFunctions(): Functions | null {
  const app = getFirebaseApp();
  if (!app) return null;
  if (!functionsInstance) {
    const region = process.env.NEXT_PUBLIC_FIREBASE_FUNCTIONS_REGION || 'asia-south1';
    functionsInstance = getFunctions(app, region);
  }
  return functionsInstance;
}
