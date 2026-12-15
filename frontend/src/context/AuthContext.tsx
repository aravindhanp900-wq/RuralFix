'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendEmailVerification,
  sendPasswordResetEmail,
  confirmPasswordReset,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  onIdTokenChanged,
  reload,
  linkWithPopup,
  EmailAuthProvider,
  linkWithCredential,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import {
  getFirebaseAuth,
  getFirebaseDb,
  getFirebaseFunctions,
  getFirebaseConfigurationErrorMessage,
  isFirebaseConfigured,
} from '../services/firebase/client';
import { parseBrowserAndDevice } from '../services/firebase/device';
import { PublicRegistrationRole, UserProfileDoc, UserRole } from '../types';

export interface LoginSecurityResult {
  emailStatus: 'sent' | 'failed' | 'rate_limited' | 'skipped' | 'unavailable';
  isNewDevice: boolean;
  isNewLocation: boolean;
  approximateLocation?: string;
}

interface AuthContextType {
  firebaseUser: User | null;
  userProfile: UserProfileDoc | null;
  role: UserRole;
  loading: boolean;
  isConfigured: boolean;
  lastSecurityAlert: LoginSecurityResult | null;
  clearSecurityAlert: () => void;
  registerWithEmail: (params: {
    fullName: string;
    email: string;
    password: string;
    role: PublicRegistrationRole;
  }) => Promise<{ needsVerification: boolean }>;
  loginWithEmail: (email: string, password: string) => Promise<{
    user: User;
    profile: UserProfileDoc;
    security: LoginSecurityResult;
  }>;
  loginWithGoogle: () => Promise<{
    user: User;
    profile: UserProfileDoc;
    security: LoginSecurityResult;
  } | null>;
  resendVerificationEmail: () => Promise<void>;
  refreshVerificationStatus: () => Promise<boolean>;
  sendPasswordReset: (email: string) => Promise<void>;
  completePasswordReset: (oobCode: string, newPassword: string) => Promise<void>;
  linkGoogleToCurrentUser: () => Promise<void>;
  linkPasswordToCurrentUser: (password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function mapFirebaseAuthError(error: any): string {
  const code = error?.code || '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please sign in or reset your password.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 8 characters with uppercase, lowercase, numbers, and symbols.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Invalid email or password. Please check your credentials and try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes before trying again.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Contact your Panchayat administrator.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completion.';
    case 'auth/popup-blocked':
      return 'Popup was blocked by your browser. Redirecting to Google Sign-In...';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using another sign-in method. Sign in with your existing method first to link Google.';
    case 'auth/expired-action-code':
    case 'auth/invalid-action-code':
      return 'This verification or password reset link has expired or is invalid. Request a new one.';
    case 'auth/requires-recent-login':
      return 'Please sign in again before performing this sensitive security action.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized for Firebase Authentication. Add it under Firebase Console → Authentication → Settings → Authorized domains.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is disabled. Enable the provider under Firebase Console → Authentication → Sign-in method.';
    case 'auth/network-request-failed':
      return 'Could not reach Firebase Authentication. Check your network connection and try again.';
    case 'auth/invalid-api-key':
    case 'auth/auth-domain-config-required':
      return 'Firebase web configuration is invalid or incomplete. Check the Firebase project values configured for this deployment.';
    case 'auth/invalid-oauth-client-id':
      return 'Google Sign-In is not configured correctly for this Firebase project. Check the Google provider and OAuth client settings.';
    default:
      return error?.message || 'Authentication failed. Please try again.';
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfileDoc | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [firebaseConfigured, setFirebaseConfigured] = useState(isFirebaseConfigured);
  const [lastSecurityAlert, setLastSecurityAlert] = useState<LoginSecurityResult | null>(null);
  const redirectCheckedRef = useRef(false);

  const syncServerSessionCookie = useCallback(async (user: User | null) => {
    try {
      if (user) {
        const idToken = await user.getIdToken();
        await fetch('/api/auth/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken }),
        });
      } else {
        await fetch('/api/auth/session', { method: 'DELETE' });
      }
    } catch (err) {
      console.warn('Session cookie sync skipped:', err);
    }
  }, []);

  const ensureUserProfile = useCallback(
    async (
      user: User,
      preferredRole: PublicRegistrationRole = 'citizen',
      fallbackName?: string
    ): Promise<UserProfileDoc> => {
      const db = getFirebaseDb();
      const nowIso = new Date().toISOString();
      const safeName =
        fallbackName?.trim() ||
        user.displayName?.trim() ||
        user.email?.split('@')[0] ||
        'RuralFix User';

      if (!db) {
        return {
          uid: user.uid,
          fullName: safeName,
          email: user.email || '',
          role: preferredRole,
          emailVerified: user.emailVerified,
          createdAt: nowIso,
          lastLoginAt: nowIso,
        };
      }

      const userRef = doc(db, 'users', user.uid);
      const snap = await getDoc(userRef);

      if (!snap.exists()) {
        // Public registration strictly permits only 'citizen' or 'farmer'
        const safeRole: PublicRegistrationRole =
          preferredRole === 'farmer' ? 'farmer' : 'citizen';

        const newDoc: UserProfileDoc = {
          uid: user.uid,
          fullName: safeName,
          email: user.email || '',
          role: safeRole,
          emailVerified: user.emailVerified,
          createdAt: nowIso,
          lastLoginAt: nowIso,
        };
        await setDoc(userRef, newDoc);
        return newDoc;
      }

      const existing = snap.data() as UserProfileDoc;
      const updates: Partial<UserProfileDoc> = {
        lastLoginAt: nowIso,
        emailVerified: user.emailVerified,
      };

      try {
        await updateDoc(userRef, updates);
      } catch (err) {
        console.warn('Profile timestamp update warning:', err);
      }

      return {
        ...existing,
        ...updates,
      };
    },
    []
  );

  const triggerLoginNotification = useCallback(
    async (user: User, loginMethod: 'Email & Password' | 'Google Sign-In'): Promise<LoginSecurityResult> => {
      const functions = getFirebaseFunctions();
      if (!functions) {
        return { emailStatus: 'unavailable', isNewDevice: false, isNewLocation: false };
      }

      try {
        const deviceInfo = parseBrowserAndDevice();
        const notifyFn = httpsCallable<
          {
            deviceId: string;
            deviceName: string;
            browser: string;
            loginMethod: string;
            idempotencyKey: string;
            appUrl: string;
          },
          LoginSecurityResult
        >(functions, 'notifyLoginSecurity');

        const tokenResult = await user.getIdTokenResult();
        const authTime = tokenResult.issuedAtTime || new Date().toISOString().slice(0, 16);
        const idempotencyKey = `${user.uid}:${loginMethod}:${authTime}`;

        const res = await notifyFn({
          deviceId: deviceInfo.deviceId,
          deviceName: deviceInfo.deviceName,
          browser: deviceInfo.browser,
          loginMethod,
          idempotencyKey,
          appUrl: typeof window !== 'undefined' ? window.location.origin : '',
        });

        const result: LoginSecurityResult = {
          emailStatus: res.data?.emailStatus || 'sent',
          isNewDevice: Boolean(res.data?.isNewDevice),
          isNewLocation: Boolean(res.data?.isNewLocation),
          approximateLocation: res.data?.approximateLocation,
        };
        setLastSecurityAlert(result);
        return result;
      } catch (err) {
        // Never block valid login if email delivery fails
        console.warn('Login notification Cloud Function warning:', err);
        return { emailStatus: 'failed', isNewDevice: false, isNewLocation: false };
      }
    },
    []
  );

  // Listen to Firebase Auth state & ID token changes
  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!auth) {
      setFirebaseConfigured(false);
      setLoading(false);
      return;
    }
    setFirebaseConfigured(true);

    // Handle Google redirect sign-in result if returning from redirect flow
    if (!redirectCheckedRef.current) {
      redirectCheckedRef.current = true;
      getRedirectResult(auth)
        .then(async (cred) => {
          if (cred?.user) {
            const profile = await ensureUserProfile(cred.user, 'citizen');
            setUserProfile(profile);
            await syncServerSessionCookie(cred.user);
            await triggerLoginNotification(cred.user, 'Google Sign-In');
          }
        })
        .catch((err) => {
          console.warn('Google redirect result warning:', err);
        });
    }

    const unsubscribe = onIdTokenChanged(auth, async (user) => {
      setFirebaseUser(user);

      if (user) {
        await syncServerSessionCookie(user);
        try {
          const db = getFirebaseDb();
          if (db) {
            const snap = await getDoc(doc(db, 'users', user.uid));
            if (snap.exists()) {
              setUserProfile({
                ...(snap.data() as UserProfileDoc),
                emailVerified: user.emailVerified,
              });
            } else {
              const created = await ensureUserProfile(user, 'citizen');
              setUserProfile(created);
            }
          }
        } catch (err) {
          console.warn('Error loading Firestore user profile:', err);
        }
      } else {
        setUserProfile(null);
        await syncServerSessionCookie(null);
      }

      setLoading(false);
    });

    return () => unsubscribe();
  }, [ensureUserProfile, syncServerSessionCookie, triggerLoginNotification]);

  const registerWithEmail = async (params: {
    fullName: string;
    email: string;
    password: string;
    role: PublicRegistrationRole;
  }): Promise<{ needsVerification: boolean }> => {
    const auth = getFirebaseAuth();
    if (!auth) {
      throw new Error(getFirebaseConfigurationErrorMessage());
    }

    // Strictly enforce public registration role restriction
    if (params.role !== 'citizen' && params.role !== 'farmer') {
      throw new Error('Public registration is restricted to Citizen or Farmer accounts.');
    }

    const cred = await createUserWithEmailAndPassword(auth, params.email.trim(), params.password);
    await updateProfile(cred.user, { displayName: params.fullName.trim() });

    const profile = await ensureUserProfile(cred.user, params.role, params.fullName.trim());
    setUserProfile(profile);

    await sendEmailVerification(cred.user, {
      url: `${window.location.origin}/login?verified=1`,
    });

    await syncServerSessionCookie(cred.user);
    return { needsVerification: !cred.user.emailVerified };
  };

  const loginWithEmail = async (email: string, password: string) => {
    const auth = getFirebaseAuth();
    if (!auth) {
      throw new Error(getFirebaseConfigurationErrorMessage());
    }

    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    await reload(cred.user);

    const profile = await ensureUserProfile(cred.user, 'citizen');
    setUserProfile(profile);
    await syncServerSessionCookie(cred.user);

    let security: LoginSecurityResult = {
      emailStatus: 'skipped',
      isNewDevice: false,
      isNewLocation: false,
    };

    if (cred.user.emailVerified) {
      security = await triggerLoginNotification(cred.user, 'Email & Password');
    }

    return { user: cred.user, profile, security };
  };

  const loginWithGoogle = async () => {
    const auth = getFirebaseAuth();
    if (!auth) {
      throw new Error(getFirebaseConfigurationErrorMessage());
    }

    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });

    try {
      const cred = await signInWithPopup(auth, provider);
      const profile = await ensureUserProfile(cred.user, 'citizen');
      setUserProfile(profile);
      await syncServerSessionCookie(cred.user);
      const security = await triggerLoginNotification(cred.user, 'Google Sign-In');
      return { user: cred.user, profile, security };
    } catch (err: any) {
      if (err?.code === 'auth/popup-blocked') {
        await signInWithRedirect(auth, provider);
        return null;
      }
      throw err;
    }
  };

  const resendVerificationEmail = async () => {
    const auth = getFirebaseAuth();
    if (!auth?.currentUser) {
      throw new Error('No signed-in user found.');
    }
    await sendEmailVerification(auth.currentUser, {
      url: `${window.location.origin}/login?verified=1`,
    });
  };

  const refreshVerificationStatus = async (): Promise<boolean> => {
    const auth = getFirebaseAuth();
    if (!auth?.currentUser) return false;

    await reload(auth.currentUser);
    const updatedUser = auth.currentUser;
    setFirebaseUser(updatedUser);

    if (updatedUser.emailVerified) {
      const profile = await ensureUserProfile(updatedUser, 'citizen');
      setUserProfile(profile);
      await syncServerSessionCookie(updatedUser);
      await triggerLoginNotification(updatedUser, 'Email & Password');
    }
    return updatedUser.emailVerified;
  };

  const sendPasswordReset = async (email: string) => {
    const auth = getFirebaseAuth();
    if (!auth) {
      throw new Error(getFirebaseConfigurationErrorMessage());
    }
    await sendPasswordResetEmail(auth, email.trim(), {
      url: `${window.location.origin}/login`,
    });
  };

  const completePasswordReset = async (oobCode: string, newPassword: string) => {
    const auth = getFirebaseAuth();
    if (!auth) {
      throw new Error(getFirebaseConfigurationErrorMessage());
    }
    await confirmPasswordReset(auth, oobCode, newPassword);
  };

  const linkGoogleToCurrentUser = async () => {
    const auth = getFirebaseAuth();
    if (!auth?.currentUser) throw new Error('Sign in first to link Google.');
    const provider = new GoogleAuthProvider();
    await linkWithPopup(auth.currentUser, provider);
  };

  const linkPasswordToCurrentUser = async (password: string) => {
    const auth = getFirebaseAuth();
    if (!auth?.currentUser?.email) throw new Error('Sign in with a valid email first.');
    const credential = EmailAuthProvider.credential(auth.currentUser.email, password);
    await linkWithCredential(auth.currentUser, credential);
  };

  const logout = async () => {
    const auth = getFirebaseAuth();
    setLastSecurityAlert(null);
    await syncServerSessionCookie(null);
    if (auth) {
      await signOut(auth);
    }
    setFirebaseUser(null);
    setUserProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        userProfile,
        role: userProfile?.role || 'citizen',
        loading,
        isConfigured: firebaseConfigured,
        lastSecurityAlert,
        clearSecurityAlert: () => setLastSecurityAlert(null),
        registerWithEmail,
        loginWithEmail,
        loginWithGoogle,
        resendVerificationEmail,
        refreshVerificationStatus,
        sendPasswordReset,
        completePasswordReset,
        linkGoogleToCurrentUser,
        linkPasswordToCurrentUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};
