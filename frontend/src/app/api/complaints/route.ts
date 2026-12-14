import { NextResponse } from 'next/server';
import { INITIAL_COMPLAINTS } from '@/utils/mockData';
import { requireServerRole } from '@/services/firebase/admin';
import { ALL_ROLES } from '@/services/firebase/rbac';

const firebaseEnabled = Boolean(
  process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
);

export async function GET(request: Request) {
  if (firebaseEnabled) {
    const auth = await requireServerRole(request, ALL_ROLES);
    if (!auth.ok) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status });
    }
  }

  return NextResponse.json({
    success: true,
    data: INITIAL_COMPLAINTS,
    count: INITIAL_COMPLAINTS.length,
  });
}

export async function POST(request: Request) {
  if (firebaseEnabled) {
    const auth = await requireServerRole(request, ['citizen', 'farmer', 'worker', 'authority', 'admin']);
    if (!auth.ok) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status });
    }
  }

  try {
    const body = await request.json();
    const newId = `RF-2026-${Math.floor(100 + Math.random() * 900)}`;
    const newComplaint = {
      ...body,
      id: newId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    return NextResponse.json({
      success: true,
      message: 'Complaint recorded successfully',
      data: newComplaint,
    });
  } catch {
    return NextResponse.json({ success: false, error: 'Invalid payload' }, { status: 400 });
  }
}
