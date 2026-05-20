import { NextResponse } from 'next/server'
import { validateTelemetryPayload } from '@/app/lib/telemetry'
import { getSupabaseAdmin } from '@/app/utils/supabase'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  const auth = request.headers.get('authorization') || ''
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null

  if (!token || token !== process.env.TELEMETRY_SECRET_TOKEN) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 })
  }

  const validation = validateTelemetryPayload(body)
  if (!validation.ok) {
    return NextResponse.json(
      { error: 'Validation failed', details: validation.errors },
      { status: 400 },
    )
  }

  const { data, error } = await getSupabaseAdmin()
    .from('daily_activities')
    .upsert(validation.payload, { onConflict: 'date' })

  if (error) {
    return NextResponse.json(
      { error: 'Database error', details: error.message },
      { status: 500 },
    )
  }

  return NextResponse.json({ ok: true, data }, { status: 200 })
}
