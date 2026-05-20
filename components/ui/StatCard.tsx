export type StatVariant = 'blue' | 'green' | 'yellow' | 'gray'

export function StatCard({
  label,
  value,
  hint,
  variant = 'gray',
}: {
  label: string
  value: string
  hint?: string
  variant?: StatVariant
}) {
  const labelColor = {
    blue: 'text-blue-400',
    green: 'text-green-400',
    yellow: 'text-yellow-400',
    gray: 'text-gray-400',
  }[variant]

  return (
    <article className={`card stat-card stat-card--${variant}`}>
      <div className="stat-accent" aria-hidden />
      <p className={`text-xs font-semibold uppercase tracking-wide ${labelColor}`}>{label}</p>
      <p className="mt-2 text-2xl font-bold tracking-tight text-gray-50 sm:text-3xl">{value}</p>
      {hint ? <p className="mt-2 text-xs leading-relaxed text-gray-500">{hint}</p> : null}
    </article>
  )
}
