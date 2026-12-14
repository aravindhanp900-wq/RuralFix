import { NextResponse } from 'next/server';
import { ChatComplaint, ChatHistoryItem, processChatMessage } from '@/services/chatEngine';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeHistory(value: unknown): ChatHistoryItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .slice(-20)
    .filter(
      (item): item is Record<string, unknown> =>
        isRecord(item) &&
        (item.sender === 'user' || item.sender === 'bot') &&
        typeof item.text === 'string'
    )
    .map((item) => ({
      sender: item.sender as 'user' | 'bot',
      text: (item.text as string).slice(0, 2000),
      ...(typeof item.intent === 'string' ? { intent: item.intent.slice(0, 80) } : {}),
      ...(typeof item.entity === 'string' ? { entity: item.entity.slice(0, 120) } : {}),
      ...(typeof item.detectedIntent === 'string'
        ? { detectedIntent: item.detectedIntent.slice(0, 80) }
        : {}),
      ...(typeof item.detectedEntity === 'string'
        ? { detectedEntity: item.detectedEntity.slice(0, 120) }
        : {}),
    }));
}

function normalizeComplaints(value: unknown): ChatComplaint[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 100).flatMap((item) => {
    if (
      !isRecord(item) ||
      typeof item.id !== 'string' ||
      typeof item.title !== 'string' ||
      typeof item.category !== 'string' ||
      typeof item.status !== 'string' ||
      typeof item.createdAt !== 'string' ||
      !isRecord(item.location) ||
      typeof item.location.address !== 'string' ||
      typeof item.location.village !== 'string'
    ) {
      return [];
    }

    const assignedWorker =
      isRecord(item.assignedWorker) &&
      typeof item.assignedWorker.name === 'string' &&
      typeof item.assignedWorker.specialization === 'string'
        ? {
            name: item.assignedWorker.name.slice(0, 100),
            specialization: item.assignedWorker.specialization.slice(0, 120),
          }
        : undefined;

    return [
      {
        id: item.id.slice(0, 80),
        title: item.title.slice(0, 200),
        category: item.category.slice(0, 80),
        status: item.status.slice(0, 40),
        createdAt: item.createdAt.slice(0, 40),
        location: {
          address: item.location.address.slice(0, 200),
          village: item.location.village.slice(0, 100),
        },
        ...(assignedWorker ? { assignedWorker } : {}),
        ...(typeof item.repairNotes === 'string' ? { repairNotes: item.repairNotes.slice(0, 500) } : {}),
      },
    ];
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: 'Request body must be valid JSON.' }, { status: 400 });
  }
  if (!isRecord(body)) {
    return NextResponse.json({ success: false, error: 'Request body must be an object.' }, { status: 400 });
  }
  if (typeof body.message !== 'string' || body.message.trim().length === 0 || body.message.length > 2000) {
    return NextResponse.json(
      { success: false, error: 'Message must contain 1 to 2000 characters.' },
      { status: 400 }
    );
  }
  if (body.language !== undefined && body.language !== 'en' && body.language !== 'ta') {
    return NextResponse.json({ success: false, error: 'Language must be en or ta.' }, { status: 400 });
  }

  try {
    const response = processChatMessage({
      query: body.message.trim(),
      history: normalizeHistory(body.history),
      complaints: normalizeComplaints(body.complaints),
      language: body.language === 'ta' ? 'ta' : 'en',
    });

    return NextResponse.json({
      success: true,
      reply: response.text,
      actionLink: response.actionLink,
      detectedIntent: response.detectedIntent,
      detectedEntity: response.detectedEntity,
    });
  } catch (error) {
    console.error('AgroBot chat processing failed:', error);
    return NextResponse.json({ success: false, error: 'Chat processing failed' }, { status: 500 });
  }
}

