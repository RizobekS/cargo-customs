import {NextResponse} from 'next/server';
import {leadSchema} from '@/lib/validation';
import {consumeRateLimit} from '@/lib/rate-limit';
import {saveLead} from '@/lib/leads/server';

export const runtime = 'nodejs';

function getClientKey(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || request.headers.get('x-real-ip') || 'anonymous';
}

export async function POST(request: Request) {
  const limit = consumeRateLimit(getClientKey(request));
  if (!limit.allowed) {
    return NextResponse.json(
      {ok: false, error: 'rate_limited'},
      {status: 429, headers: {'retry-after': String(limit.retryAfter)}}
    );
  }

  const raw = await request.text();
  if (Buffer.byteLength(raw, 'utf8') > 8_192) {
    return NextResponse.json({ok: false, error: 'payload_too_large'}, {status: 413});
  }

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return NextResponse.json({ok: false, error: 'invalid_json'}, {status: 400});
  }

  const parsed = leadSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      {ok: false, error: 'validation_failed', fields: parsed.error.flatten().fieldErrors},
      {status: 400}
    );
  }

  if (parsed.data.website) {
    return NextResponse.json({ok: true}, {status: 202});
  }

  try {
    const id = await saveLead(parsed.data);
    return NextResponse.json({ok: true, id});
  } catch {
    console.error('[leads] database write failed', {source: parsed.data.source});
    return NextResponse.json({ok: false, error: 'storage_unavailable'}, {status: 503});
  }
}
