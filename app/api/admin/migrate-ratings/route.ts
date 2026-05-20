import { NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * One-time migration runner (production).
 * POST with Authorization: Bearer <TELEMETRY_SECRET_TOKEN>
 * Requires DATABASE_URL on Vercel / .env.local
 */
export async function POST(request: Request) {
  const auth = request.headers.get('authorization') || ''
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null

  if (!token || token !== process.env.TELEMETRY_SECRET_TOKEN) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const connectionString = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL
  if (!connectionString) {
    return NextResponse.json(
      {
        error: 'DATABASE_URL not configured',
        hint: 'Add Supabase connection URI to Vercel env, then retry.',
      },
      { status: 500 },
    )
  }

  const sqlPath = path.join(process.cwd(), 'supabase/migrations/002_application_ratings.sql')
  const sql = fs.readFileSync(sqlPath, 'utf8')

  try {
    const { default: pg } = await import('pg')
    const client = new pg.Client({
      connectionString,
      ssl: { rejectUnauthorized: false },
    })
    await client.connect()
    await client.query(sql)
    const { rows } = await client.query<{ exists: boolean }>(
      `select exists (
        select 1 from information_schema.tables
        where table_schema = 'public' and table_name = 'application_ratings'
      ) as exists`,
    )
    await client.end()

    return NextResponse.json({
      ok: true,
      tableReady: rows[0]?.exists === true,
    })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Migration failed'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
