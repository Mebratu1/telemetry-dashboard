'use client'

import { useCallback, useEffect, useState } from 'react'
import { MessageSquare, Star } from 'lucide-react'
import {
  formatRatingAverage,
  getOrCreateRaterKey,
  type RatingsSummary,
} from '@/app/lib/ratings'
import { StarRating, StarRatingDisplay } from '@/components/rating/StarRating'

function ratingHeaders(): HeadersInit {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  const raterKey = getOrCreateRaterKey()
  if (raterKey) headers['x-rater-key'] = raterKey
  return headers
}

export function AppRatingPanel() {
  const [summary, setSummary] = useState<RatingsSummary | null>(null)
  const [stars, setStars] = useState(0)
  const [comment, setComment] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const loadRatings = useCallback(async (options?: { silent?: boolean }) => {
    const silent = options?.silent ?? false
    if (!silent) setLoading(true)
    setError(null)
    try {
      const raterKey = getOrCreateRaterKey()
      const url = raterKey
        ? `/api/ratings?raterKey=${encodeURIComponent(raterKey)}`
        : '/api/ratings'

      const res = await fetch(url, { cache: 'no-store', credentials: 'include' })
      const body = (await res.json()) as RatingsSummary & { error?: string; details?: string }

      if (!res.ok) {
        throw new Error(body.details || body.error || 'Failed to load ratings')
      }

      setSummary(body)
      if (body.userRating) {
        setStars(body.userRating.stars)
        setComment(body.userRating.comment ?? '')
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not load ratings')
    } finally {
      if (!silent) setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    const run = async () => {
      if (!cancelled) setLoading(true)
      try {
        const raterKey = getOrCreateRaterKey()
        const url = raterKey
          ? `/api/ratings?raterKey=${encodeURIComponent(raterKey)}`
          : '/api/ratings'
        const res = await fetch(url, { cache: 'no-store', credentials: 'include' })
        const body = (await res.json()) as RatingsSummary & { error?: string; details?: string }
        if (!res.ok) throw new Error(body.details || body.error || 'Failed to load ratings')
        if (!cancelled) {
          setSummary(body)
          setError(null)
          if (body.userRating) {
            setStars(body.userRating.stars)
            setComment(body.userRating.comment ?? '')
          }
        }
      } catch (err: unknown) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load ratings')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void run()
    return () => {
      cancelled = true
    }
  }, [])

  const submitRating = async () => {
    if (stars < 1 || stars > 5) {
      setMessage('Please select a star rating first.')
      return
    }

    setSubmitting(true)
    setMessage(null)
    setError(null)

    try {
      const res = await fetch('/api/ratings', {
        method: 'POST',
        headers: ratingHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          stars,
          comment: comment.trim() || null,
          raterKey: getOrCreateRaterKey(),
        }),
      })

      const body = (await res.json()) as RatingsSummary & {
        ok?: boolean
        error?: string
        details?: string
      }

      if (!res.ok) {
        throw new Error(body.details || body.error || 'Failed to submit rating')
      }

      setSummary(body)
      setMessage('Thank you for rating Telemetry Core OS!')
      window.dispatchEvent(new CustomEvent('telemetry-ratings-updated', { detail: body }))
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not save rating')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="rounded-xl border border-gray-700 bg-gray-800/50 p-4" aria-labelledby="app-rating-heading">
      <div className="flex items-start gap-3 border-b border-gray-700/60 pb-3">
        <div className="icon-box icon-box--yellow shrink-0">
          <Star size={18} className="fill-yellow-500 text-yellow-500" aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <h3 id="app-rating-heading" className="font-semibold text-gray-50">
            Application rating
          </h3>
          <p className="text-sm text-gray-400">Help us improve your experience</p>
        </div>
      </div>

      {loading ? (
        <div className="mt-4 space-y-2" aria-busy="true">
          <div className="h-5 w-2/3 animate-pulse rounded bg-gray-700" />
          <div className="h-10 w-full animate-pulse rounded bg-gray-700" />
        </div>
      ) : (
        <>
          {summary && summary.count > 0 ? (
            <div className="mt-4">
              <StarRatingDisplay average={summary.average} count={summary.count} size="md" />
              <div className="mt-3 flex gap-1">
                {([5, 4, 3, 2, 1] as const).map((level) => {
                  const n = summary.distribution[level] ?? 0
                  const pct = summary.count > 0 ? Math.round((n / summary.count) * 100) : 0
                  return (
                    <div key={level} className="flex flex-1 flex-col items-center gap-1">
                      <span className="text-[10px] text-gray-500">{level}★</span>
                      <div className="h-12 w-full overflow-hidden rounded bg-gray-900">
                        <div
                          className="w-full rounded bg-yellow-500 transition-all"
                          style={{ height: `${Math.max(pct, 4)}%`, marginTop: `${100 - Math.max(pct, 4)}%` }}
                          title={`${n} ratings`}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ) : (
            <p className="mt-3 text-sm text-gray-500">No ratings yet — be the first to rate.</p>
          )}

          <div className="mt-5">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-yellow-400">
              {summary?.userRating ? 'Update your rating' : 'Your rating'}
            </p>
            <StarRating value={stars} onChange={setStars} size="lg" />
          </div>

          <label className="mt-4 block">
            <span className="mb-1.5 flex items-center gap-1.5 text-xs text-gray-400">
              <MessageSquare size={14} aria-hidden />
              Optional feedback
            </span>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={500}
              rows={3}
              placeholder="What do you like or what should we improve?"
              className="input-field resize-none text-sm"
            />
            <span className="mt-1 block text-right text-xs text-gray-500">{comment.length}/500</span>
          </label>

          {error ? (
            <p className="mt-3 text-sm text-yellow-300" role="alert">
              {error}
            </p>
          ) : null}
          {message ? (
            <p className="mt-3 text-sm text-green-400" role="status">
              {message}
            </p>
          ) : null}

          <button
            type="button"
            onClick={() => void submitRating()}
            disabled={submitting || stars < 1}
            className="btn-primary mt-4 w-full"
          >
            {submitting ? 'Saving…' : summary?.userRating ? 'Update rating' : 'Submit rating'}
          </button>

          {summary?.userRating ? (
            <p className="mt-2 text-center text-xs text-gray-500">
              You rated {formatRatingAverage(summary.userRating.stars)} / 5
            </p>
          ) : null}
        </>
      )}
    </section>
  )
}
