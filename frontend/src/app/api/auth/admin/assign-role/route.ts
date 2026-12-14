import { NextResponse } from 'next/server';
import {
  getAdminAuth,
  getAdminFirestore,
  requireServerRole,
} from '@/services/firebase/admin';
import { ALL_ROLES } from '@/services/firebase/rbac';
import { UserRole } from '@/types';

export async function GET(request: Request) {
  const authCheck = await requireServerRole(request, ['admin']);
  if (!authCheck.ok) {
    return NextResponse.json(
      { success: false, error: authCheck.error },
      { status: authCheck.status }
    );
  }

  const db = getAdminFirestore();
  if (!db) {
    return NextResponse.json(
      {
        success: false,
        error:
          'Firebase Admin SDK credentials are not configured on the server. Add FIREBASE_SERVICE_ACCOUNT_KEY to .env.local.',
      },
      { status: 503 }
    );
  }

  try {
    const [usersSnap, logsSnap] = await Promise.all([
      db.collection('users').orderBy('createdAt', 'desc').limit(50).get(),
      db.collection('loginNotifications').orderBy('loginTime', 'desc').limit(30).get(),
    ]);

    const users = usersSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    const loginNotifications = logsSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

    return NextResponse.json({ success: true, users, loginNotifications });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to load admin records.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const authCheck = await requireServerRole(request, ['admin']);
  if (!authCheck.ok) {
    return NextResponse.json(
      { success: false, error: authCheck.error },
      { status: authCheck.status }
    );
  }

  const adminAuth = getAdminAuth();
  const db = getAdminFirestore();
  if (!adminAuth || !db) {
    return NextResponse.json(
      {
        success: false,
        error:
          'Firebase Admin SDK credentials are required to assign privileged roles server-side.',
      },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const targetUid = typeof body?.targetUid === 'string' ? body.targetUid.trim() : '';
    const nextRole = body?.role as UserRole;

    if (!targetUid || !ALL_ROLES.includes(nextRole)) {
      return NextResponse.json(
        { success: false, error: 'Valid targetUid and role are required.' },
        { status: 400 }
      );
    }

    await adminAuth.setCustomUserClaims(targetUid, { role: nextRole });
    await db.collection('users').doc(targetUid).set(
      {
        role: nextRole,
        roleUpdatedAt: new Date().toISOString(),
        roleUpdatedBy: authCheck.user.uid,
      },
      { merge: true }
    );

    return NextResponse.json({
      success: true,
      targetUid,
      role: nextRole,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Role assignment failed.' },
      { status: 500 }
    );
  }
}
