export function LiveBadge({ isLive }: { isLive: boolean }) {
  return (
    <span
      className={`inline-flex min-h-[28px] items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
        isLive
          ? 'bg-green-600/15 text-green-400 ring-1 ring-green-600/40'
          : 'bg-yellow-500/15 text-yellow-400 ring-1 ring-yellow-500/40'
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${isLive ? 'animate-pulse bg-green-500' : 'bg-yellow-500'}`}
        aria-hidden
      />
      {isLive ? 'Live' : 'Offline'}
    </span>
  )
}
