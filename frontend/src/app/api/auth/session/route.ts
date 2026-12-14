import { NextResponse } from 'next/server';
import { verifyFirebaseIdToken } from '@/services/firebase/admin';

const COOKIE_NAME = 'rf_id_token';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const idToken = typeof body?.idToken === 'string' ? body.idToken : '';

    if (!idToken) {
      return NextResponse.json({ success: false, error: 'Missing idToken.' }, { status: 400 });
    }

    const verified = await verifyFirebaseIdToken(idToken);
    if (!verified) {
      return NextResponse.json(
        { success: false, error: 'Invalid or expired Firebase ID token.' },
        { status: 401 }
      );
    }

    const response = NextResponse.json({
      success: true,
      user: {
        uid: verified.uid,
        email: verified.email,
        emailVerified: verified.emailVerified,
        role: verified.role,
      },
    });

    response.cookies.set({
      name: COOKIE_NAME,
      value: idToken,
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60, // 1 hour (refreshed automatically on token refresh)
    });

    return response;
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to establish session.' },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.set({
    name: COOKIE_NAME,
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
  return response;
}
