export type AppRating = {
  stars: number
  comment: string | null
  updatedAt: string
}

export type RatingsSummary = {
  average: number
  count: number
  distribution: Record<1 | 2 | 3 | 4 | 5, number>
  userRating: AppRating | null
}

export function formatRatingAverage(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '—'
  return value.toFixed(1)
}

export const RATER_KEY_STORAGE = 'telemetry-rater-key'

export function getOrCreateRaterKey(): string {
  if (typeof window === 'undefined') return ''
  let key = localStorage.getItem(RATER_KEY_STORAGE)
  if (!key) {
    key = crypto.randomUUID()
    localStorage.setItem(RATER_KEY_STORAGE, key)
  }
  return key
}
