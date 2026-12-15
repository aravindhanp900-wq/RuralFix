import { Buffer } from 'node:buffer';
import { NextResponse } from 'next/server';
import {
  analyzePlantImage,
  getMaxRequestBytes,
  ImageRequestError,
  PlantModelResponseError,
  PlantModelUnavailableError,
} from '@/services/plantDiseaseInference';

export const runtime = 'nodejs';

async function readJsonBody(request: Request): Promise<unknown> {
  const declaredLength = Number(request.headers.get('content-length') || 0);
  const maxBytes = getMaxRequestBytes();
  if (declaredLength > maxBytes) {
    throw new ImageRequestError('Request is too large. Maximum request size is 7 MB.', 413);
  }

  const reader = request.body?.getReader();
  if (!reader) throw new ImageRequestError('Request body is required.', 400);

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > maxBytes) {
      await reader.cancel();
      throw new ImageRequestError('Request is too large. Maximum request size is 7 MB.', 413);
    }
    chunks.push(value);
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
  } catch {
    throw new ImageRequestError('Request body must be valid JSON.', 400);
  }
}

export async function POST(request: Request) {
  try {
    const body = await readJsonBody(request);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new ImageRequestError('Request body must be a JSON object.', 400);
    }

    const requestBody = body as Record<string, unknown>;
    if (typeof requestBody.cropHint === 'string' && requestBody.cropHint.length > 80) {
      throw new ImageRequestError('Crop hint must be 80 characters or fewer.', 400);
    }

    const diagnosis = await analyzePlantImage(requestBody.image, requestBody.cropHint);
    return NextResponse.json({ success: true, diagnosis });
  } catch (error) {
    if (error instanceof ImageRequestError) {
      return NextResponse.json(
        { success: false, code: 'INVALID_IMAGE_REQUEST', error: error.message },
        { status: error.statusCode }
      );
    }
    if (error instanceof PlantModelUnavailableError) {
      return NextResponse.json(
        { success: false, code: 'MODEL_UNAVAILABLE', error: error.message },
        { status: 503 }
      );
    }
    if (error instanceof PlantModelResponseError) {
      console.error('Plant vision provider error:', error.message);
      if (error.statusCode === 429) {
        return NextResponse.json(
          {
            success: false,
            code: 'MODEL_RATE_LIMIT',
            error: 'Gemini API rate limit reached. Please wait and try again.',
          },
          { status: 429 }
        );
      }
      if (error.statusCode === 503) {
        return NextResponse.json(
          {
            success: false,
            code: 'MODEL_UNAVAILABLE',
            error: 'Gemini vision service is temporarily unavailable.',
          },
          { status: 503 }
        );
      }
      if (/API key|access to the selected model/i.test(error.message)) {
        return NextResponse.json(
          {
            success: false,
            code: 'MODEL_AUTH_ERROR',
            error: 'The configured Gemini API key is invalid or lacks access to the selected model.',
          },
          { status: 502 }
        );
      }
      return NextResponse.json(
        {
          success: false,
          code: 'MODEL_RESPONSE_ERROR',
          error: 'The AI service could not return a valid prediction. Please try again later.',
        },
        { status: 502 }
      );
    }

    console.error('Plant disease analysis failed:', error);
    return NextResponse.json(
      { success: false, code: 'ANALYSIS_FAILED', error: 'Plant image analysis failed.' },
      { status: 500 }
    );
  }
}
