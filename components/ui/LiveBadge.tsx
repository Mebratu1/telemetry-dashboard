export function LiveBadge({ isLive }: { isLive: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
        isLive
          ? 'bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-500/30'
          : 'bg-amber-500/10 text-amber-300 ring-1 ring-amber-500/30'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${isLive ? 'animate-pulse bg-emerald-400' : 'bg-amber-400'}`}
        aria-hidden
      />
      {isLive ? 'Live' : 'Offline'}
    </span>
  )
}
