export default function Loading() {
  return (
    <div className="flex min-h-dvh items-center justify-center" aria-busy="true" aria-label="Loading">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-slate-700 border-t-sky-500" />
    </div>
  )
}
