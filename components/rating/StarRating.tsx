'use client'

import { Star } from 'lucide-react'

type StarRatingProps = {
  value: number
  onChange?: (value: number) => void
  size?: 'sm' | 'md' | 'lg'
  readOnly?: boolean
  label?: string
}

const sizes = {
  sm: 16,
  md: 22,
  lg: 28,
}

export function StarRating({
  value,
  onChange,
  size = 'md',
  readOnly = false,
  label = 'Rate this application',
}: StarRatingProps) {
  const iconSize = sizes[size]
  const interactive = !readOnly && onChange

  return (
    <div
      className="inline-flex items-center gap-0.5"
      role={interactive ? 'radiogroup' : 'img'}
      aria-label={interactive ? label : `${label}: ${value} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= value
        const hoverClass = interactive ? 'cursor-pointer hover:scale-110 transition-transform' : ''

        return (
          <button
            key={star}
            type="button"
            disabled={readOnly || !onChange}
            className={`rounded p-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-yellow-500 disabled:cursor-default ${hoverClass}`}
            onClick={() => onChange?.(star)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onChange?.(star)
              }
            }}
            aria-label={`${star} star${star > 1 ? 's' : ''}`}
            aria-checked={interactive ? star === value : undefined}
            role={interactive ? 'radio' : undefined}
          >
            <Star
              size={iconSize}
              className={
                filled
                  ? 'fill-yellow-500 text-yellow-500'
                  : 'fill-transparent text-gray-600'
              }
              aria-hidden
            />
          </button>
        )
      })}
    </div>
  )
}

export function StarRatingDisplay({
  average,
  count,
  size = 'sm',
}: {
  average: number
  count: number
  size?: 'sm' | 'md'
}) {
  const rounded = Math.round(average * 2) / 2
  const full = Math.floor(rounded)
  const half = rounded - full >= 0.5

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-0.5" aria-hidden>
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            size={size === 'sm' ? 14 : 18}
            className={
              i <= full
                ? 'fill-yellow-500 text-yellow-500'
                : i === full + 1 && half
                  ? 'fill-yellow-500/50 text-yellow-500'
                  : 'fill-transparent text-gray-600'
            }
          />
        ))}
      </div>
      <span className="text-sm font-semibold text-gray-100">
        {average > 0 ? average.toFixed(1) : '—'}
      </span>
      <span className="text-xs text-gray-500">
        ({count} {count === 1 ? 'rating' : 'ratings'})
      </span>
    </div>
  )
}
