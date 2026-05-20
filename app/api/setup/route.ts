import { NextResponse } from 'next/server'
import { ensureRatingsSchemaFromFile } from '@/lib/db/ensure-ratings-schema'
import { getSupabaseAdmin } from '@/app/utils/supabase'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * One-time production setup: creates ratings table + storage bucket policies.
 * POST with Authorization: Bearer <TELEMETRY_SECRET_TOKEN>
 * Requires DATABASE_URL on the server.
 */
export async function POST(request: Request) {
  const auth = request.headers.get('authorization') || ''
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null

  if (!token || token !== process.env.TELEMETRY_SECRET_TOKEN) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!process.env.DATABASE_URL && !process.env.SUPABASE_DB_URL) {
    return NextResponse.json(
      {
        error: 'DATABASE_URL not configured',
        hint: 'Add Supabase connection URI to Vercel env (Settings → Database → Connection string).',
        manualSql: 'supabase/enable-ratings-production.sql',
      },
      { status: 500 },
    )
  }

  const ok = await ensureRatingsSchemaFromFile()
  if (!ok) {
    return NextResponse.json({ error: 'Schema migration failed' }, { status: 500 })
  }

  const admin = getSupabaseAdmin()
  const { error } = await admin.from('application_ratings').select('id').limit(1)

  return NextResponse.json({
    ok: true,
    tableReady: !error,
    message: 'Ratings schema is ready. Redeploy if needed, then test /api/ratings.',
  })
}

export async function GET() {
  const admin = getSupabaseAdmin()
  const { error } = await admin.from('application_ratings').select('id').limit(1)

  return NextResponse.json({
    tableReady: !error,
    hasDatabaseUrl: Boolean(process.env.DATABASE_URL || process.env.SUPABASE_DB_URL),
    authDisabled: process.env.AUTH_DISABLED === 'true',
  })
}
