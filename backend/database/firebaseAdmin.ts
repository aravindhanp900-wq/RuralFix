import { initializeApp, getApps, cert, App } from 'firebase-admin/app';
import { getAuth, Auth } from 'firebase-admin/auth';
import { getFirestore, Firestore } from 'firebase-admin/firestore';
import { UserRole } from '../../shared/types';

let adminInitialized = false;

function getAdminApp(): App | null {
  const existing = getApps();
  if (existing.length > 0) {
    adminInitialized = true;
    return existing[0];
  }
  if (adminInitialized) return null;

  try {
    const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
    if (serviceAccountJson) {
      const parsed = JSON.parse(serviceAccountJson);
      adminInitialized = true;
      return initializeApp({
        credential: cert(parsed),
      });
    }

    const projectId =
      process.env.FIREBASE_ADMIN_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
    const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n');

    if (projectId && clientEmail && privateKey) {
      adminInitialized = true;
      return initializeApp({
        credential: cert({
          projectId,
          clientEmail,
          privateKey,
        }),
      });
    }

    return null;
  } catch (err) {
    console.warn('Firebase Admin initialization error:', err);
    return null;
  }
}

export interface VerifiedServerUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  role: UserRole;
  fullName?: string;
}

/**
 * Verifies a Firebase ID Token using Firebase Admin SDK when service credentials are
 * configured, or falls back to Firebase Auth Identity Toolkit REST lookup using the
 * project's Web API key so token verification stays active in local development.
 */
export async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedServerUser | null> {
  if (!idToken || typeof idToken !== 'string') return null;

  const app = getAdminApp();
  if (app) {
    try {
      const decoded = await getAuth(app).verifyIdToken(idToken, true);
      const db = getFirestore(app);
      const userSnap = await db.collection('users').doc(decoded.uid).get();
      const docRole = userSnap.exists ? (userSnap.data()?.role as UserRole | undefined) : undefined;
      const claimRole = decoded.role as UserRole | undefined;
      const role: UserRole = claimRole || docRole || 'citizen';

      return {
        uid: decoded.uid,
        email: decoded.email || '',
        emailVerified: Boolean(decoded.email_verified),
        role,
        fullName: userSnap.exists ? userSnap.data()?.fullName : decoded.name,
      };
    } catch (err) {
      console.warn('Admin verifyIdToken failed:', err);
      return null;
    }
  }

  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey) return null;

  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!res.ok) return null;
    const data: any = await res.json();
    const user = data?.users?.[0];
    if (!user?.localId) return null;

    let customRole: UserRole = 'citizen';
    try {
      const attrs = user.customAttributes ? JSON.parse(user.customAttributes) : {};
      if (attrs?.role) customRole = attrs.role as UserRole;
    } catch {}

    return {
      uid: user.localId,
      email: user.email || '',
      emailVerified: Boolean(user.emailVerified),
      role: customRole,
      fullName: user.displayName,
    };
  } catch {
    return null;
  }
}

export function getAdminFirestore(): Firestore | null {
  const app = getAdminApp();
  return app ? getFirestore(app) : null;
}

export function getAdminAuth(): Auth | null {
  const app = getAdminApp();
  return app ? getAuth(app) : null;
}

export function extractBearerOrCookieToken(request: Request): string | null {
  const authHeader = request.headers.get('authorization');
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    return authHeader.slice(7).trim();
  }

  const cookieHeader = request.headers.get('cookie') || '';
  const match = cookieHeader.match(/(?:^|;\s*)rf_id_token=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

export async function requireServerRole(
  request: Request,
  allowedRoles: UserRole[]
): Promise<{ ok: true; user: VerifiedServerUser } | { ok: false; status: number; error: string }> {
  const token = extractBearerOrCookieToken(request);
  if (!token) {
    return { ok: false, status: 401, error: 'Authentication required.' };
  }

  const user = await verifyFirebaseIdToken(token);
  if (!user) {
    return { ok: false, status: 401, error: 'Invalid or expired Firebase session token.' };
  }

  if (!user.emailVerified) {
    return { ok: false, status: 403, error: 'Email verification required before accessing this resource.' };
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return { ok: false, status: 403, error: 'Insufficient role permissions.' };
  }

  return { ok: true, user };
}
