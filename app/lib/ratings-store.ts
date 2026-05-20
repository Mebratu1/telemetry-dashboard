import { getSupabaseAdmin } from '@/app/utils/supabase'
import type { RatingsSummary } from '@/app/lib/ratings'

export type StoredRating = {
  user_id: string | null
  rater_key: string | null
  stars: number
  comment: string | null
  updated_at: string
}

const BUCKET = 'telemetry-ratings'
const STORE_PATH = 'ratings-store.json'

type RatingsFile = { ratings: StoredRating[] }

function buildSummary(rows: StoredRating[], userId: string | null, raterKey: string | null): RatingsSummary {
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

  let userRating: RatingsSummary['userRating'] = null
  if (userId) {
    const mine = rows.find((r) => r.user_id === userId)
    if (mine) {
      userRating = { stars: mine.stars, comment: mine.comment, updatedAt: mine.updated_at }
    }
  } else if (raterKey) {
    const mine = rows.find((r) => r.rater_key === raterKey)
    if (mine) {
      userRating = { stars: mine.stars, comment: mine.comment, updatedAt: mine.updated_at }
    }
  }

  return { average, count, distribution, userRating }
}

async function ensureBucket(admin: ReturnType<typeof getSupabaseAdmin>) {
  const { data: buckets } = await admin.storage.listBuckets()
  if (!buckets?.some((b) => b.name === BUCKET)) {
    await admin.storage.createBucket(BUCKET, {
      public: false,
      fileSizeLimit: 1024 * 512,
    })
  }
}

async function readStore(admin: ReturnType<typeof getSupabaseAdmin>): Promise<StoredRating[]> {
  await ensureBucket(admin)
  const { data, error } = await admin.storage.from(BUCKET).download(STORE_PATH)

  if (error?.message?.includes('not found') || error?.message?.includes('Object not found')) {
    return []
  }
  if (error || !data) return []

  const text = await data.text()
  try {
    const parsed = JSON.parse(text) as RatingsFile
    return Array.isArray(parsed.ratings) ? parsed.ratings : []
  } catch {
    return []
  }
}

async function writeStore(admin: ReturnType<typeof getSupabaseAdmin>, ratings: StoredRating[]) {
  await ensureBucket(admin)
  const body = JSON.stringify({ ratings } satisfies RatingsFile)
  const { error } = await admin.storage.from(BUCKET).upload(STORE_PATH, body, {
    contentType: 'application/json',
    upsert: true,
  })
  if (error) throw new Error(error.message)
}

export async function loadRatingsFromTable(
  userId: string | null,
  raterKey: string | null,
): Promise<RatingsSummary | null> {
  const admin = getSupabaseAdmin()
  const { data, error } = await admin
    .from('application_ratings')
    .select('stars, comment, updated_at, user_id, rater_key')

  if (error) {
    if (
      error.message.includes('does not exist') ||
      error.message.includes('schema cache') ||
      error.code === '42P01'
    ) {
      return null
    }
    throw new Error(error.message)
  }

  return buildSummary((data as StoredRating[]) ?? [], userId, raterKey)
}

export async function loadRatingsFromStorage(
  userId: string | null,
  raterKey: string | null,
): Promise<RatingsSummary> {
  const admin = getSupabaseAdmin()
  const rows = await readStore(admin)
  return buildSummary(rows, userId, raterKey)
}

export async function saveRatingToTable(
  row: StoredRating,
  userId: string | null,
): Promise<RatingsSummary | null> {
  const admin = getSupabaseAdmin()
  const payload = userId
    ? { user_id: userId, rater_key: null, stars: row.stars, comment: row.comment }
    : { user_id: null, rater_key: row.rater_key, stars: row.stars, comment: row.comment }

  const { error } = await admin.from('application_ratings').upsert(
    { ...payload, updated_at: row.updated_at },
    { onConflict: userId ? 'user_id' : 'rater_key' },
  )

  if (error) {
    if (
      error.message.includes('does not exist') ||
      error.message.includes('schema cache') ||
      error.code === '42P01'
    ) {
      return null
    }
    throw new Error(error.message)
  }

  return loadRatingsFromTable(userId, row.rater_key)
}

export async function saveRatingToStorage(
  row: StoredRating,
  userId: string | null,
  raterKey: string | null,
): Promise<RatingsSummary> {
  const admin = getSupabaseAdmin()
  const rows = await readStore(admin)

  const idx = rows.findIndex((r) =>
    userId ? r.user_id === userId : r.rater_key === raterKey,
  )

  if (idx >= 0) rows[idx] = row
  else rows.push(row)

  await writeStore(admin, rows)
  return buildSummary(rows, userId, raterKey)
}

export async function getRatingsSummary(
  userId: string | null,
  raterKey: string | null,
): Promise<RatingsSummary> {
  const fromTable = await loadRatingsFromTable(userId, raterKey)
  if (fromTable) return fromTable
  return loadRatingsFromStorage(userId, raterKey)
}

export async function upsertRating(
  row: StoredRating,
  userId: string | null,
  raterKey: string | null,
): Promise<RatingsSummary> {
  const fromTable = await saveRatingToTable(row, userId)
  if (fromTable) return fromTable
  return saveRatingToStorage(row, userId, raterKey)
}
