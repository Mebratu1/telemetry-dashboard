import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/app/utils/supabase'
import { createClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type RatingRow = {
  stars: number
  comment: string | null
  updated_at: string
  user_id: string | null
  rater_key: string | null
}

function buildSummary(rows: RatingRow[], userId: string | null, raterKey: string | null) {
  const distribution: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
  let sum = 0

  for (const row of rows) {
    const s = row.stars as 1 | 2 | 3 | 4 | 5
    if (s >= 1 && s <= 5) {
      distribution[s] += 1
      sum += s
    }
  }

  const count = rows.length
  const average = count > 0 ? Math.round((sum / count) * 10) / 10 : 0

  let userRating: { stars: number; comment: string | null; updatedAt: string } | null = null
  if (userId) {
    const mine = rows.find((r) => r.user_id === userId)
    if (mine) {
      userRating = {
        stars: mine.stars,
        comment: mine.comment,
        updatedAt: mine.updated_at,
      }
    }
  } else if (raterKey) {
    const mine = rows.find((r) => r.rater_key === raterKey)
    if (mine) {
      userRating = {
        stars: mine.stars,
        comment: mine.comment,
        updatedAt: mine.updated_at,
      }
    }
  }

  return { average, count, distribution, userRating }
}

async function getReadIdentity(request: Request) {
  const authDisabled = process.env.AUTH_DISABLED === 'true'

  if (!authDisabled) {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
    return { userId: user.id, raterKey: null as string | null }
  }

  const url = new URL(request.url)
  const raterKey =
    request.headers.get('x-rater-key') || url.searchParams.get('raterKey') || null

  return { userId: null as string | null, raterKey }
}

async function getWriteIdentity(request: Request, bodyRaterKey?: string) {
  const authDisabled = process.env.AUTH_DISABLED === 'true'

  if (!authDisabled) {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
    return { userId: user.id, raterKey: null as string | null }
  }

  const raterKey = request.headers.get('x-rater-key') || bodyRaterKey
  if (!raterKey || raterKey.length < 8 || raterKey.length > 64) {
    return {
      error: NextResponse.json({ error: 'Missing or invalid rater key' }, { status: 400 }),
    }
  }

  return { userId: null as string | null, raterKey }
}

export async function GET(request: Request) {
  const identity = await getReadIdentity(request)
  if ('error' in identity && identity.error) return identity.error

  const { data, error } = await getSupabaseAdmin()
    .from('application_ratings')
    .select('stars, comment, updated_at, user_id, rater_key')

  if (error) {
    return NextResponse.json(
      { error: 'Database error', details: error.message },
      { status: 500 },
    )
  }

  const summary = buildSummary(
    (data as RatingRow[]) ?? [],
    identity.userId ?? null,
    identity.raterKey ?? null,
  )

  return NextResponse.json(summary, {
    headers: { 'Cache-Control': 'no-store, max-age=0' },
  })
}

export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const record = body as { stars?: unknown; comment?: unknown; raterKey?: string }
  const identity = await getWriteIdentity(request, record.raterKey)
  if ('error' in identity && identity.error) return identity.error

  const stars = Number(record.stars)
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return NextResponse.json({ error: 'stars must be an integer from 1 to 5' }, { status: 400 })
  }

  const comment =
    record.comment === undefined || record.comment === null
      ? null
      : String(record.comment).trim().slice(0, 500) || null

  const row = identity.userId
    ? { user_id: identity.userId, rater_key: null, stars, comment }
    : { user_id: null, rater_key: identity.raterKey, stars, comment }

  const { error } = await getSupabaseAdmin().from('application_ratings').upsert(
    { ...row, updated_at: new Date().toISOString() },
    { onConflict: identity.userId ? 'user_id' : 'rater_key' },
  )

  if (error) {
    return NextResponse.json(
      { error: 'Database error', details: error.message },
      { status: 500 },
    )
  }

  const { data: allRows } = await getSupabaseAdmin()
    .from('application_ratings')
    .select('stars, comment, updated_at, user_id, rater_key')

  const summary = buildSummary(
    (allRows as RatingRow[]) ?? [],
    identity.userId ?? null,
    identity.raterKey ?? null,
  )

  return NextResponse.json({ ok: true, ...summary })
}
