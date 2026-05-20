import { NextResponse } from 'next/server'
import { ensureRatingsSchemaFromFile } from '@/lib/db/ensure-ratings-schema'
import { getSupabaseAdmin } from '@/app/utils/supabase'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const auth = request.headers.get('authorization') || ''
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null

  if (!token || token !== process.env.TELEMETRY_SECRET_TOKEN) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const ok = await ensureRatingsSchemaFromFile()
  if (!ok) {
    return NextResponse.json(
      {
        error: 'Migration failed',
        hint: 'Set DATABASE_URL or run supabase/enable-ratings-production.sql manually.',
      },
      { status: 500 },
    )
  }

  const { error } = await getSupabaseAdmin().from('application_ratings').select('id').limit(1)

  return NextResponse.json({ ok: true, tableReady: !error })
}
