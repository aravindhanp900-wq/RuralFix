import { NextResponse } from 'next/server';
import { extractBearerOrCookieToken, verifyFirebaseIdToken } from '@/services/firebase/admin';

export async function GET(request: Request) {
  const token = extractBearerOrCookieToken(request);
  if (!token) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 401 });
  }

  const verified = await verifyFirebaseIdToken(token);
  if (!verified) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 401 });
  }

  return NextResponse.json({
    authenticated: true,
    user: verified,
  });
}
