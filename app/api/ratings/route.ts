import { NextResponse } from 'next/server'
import { getRatingsSummary, upsertRating, type StoredRating } from '@/app/lib/ratings-store'
import { createClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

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

  try {
    const summary = await getRatingsSummary(identity.userId ?? null, identity.raterKey ?? null)
    return NextResponse.json(summary, {
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load ratings'
    return NextResponse.json({ error: message }, { status: 500 })
  }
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

  const row: StoredRating = {
    user_id: identity.userId,
    rater_key: identity.raterKey,
    stars,
    comment,
    updated_at: new Date().toISOString(),
  }

  try {
    const summary = await upsertRating(row, identity.userId ?? null, identity.raterKey ?? null)
    return NextResponse.json({ ok: true, ...summary })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to save rating'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
