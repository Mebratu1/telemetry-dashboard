'use client'

import { LogOut, RefreshCw } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { LiveBadge } from '@/components/ui/LiveBadge'

type AppShellProps = {
  children: React.ReactNode
  isLive: boolean
  syncedAt: string | null
  loading: boolean
  onRefresh: () => void
}

function formatSyncedAt(iso: string | null): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  })
}

export function AppShell({ children, isLive, syncedAt, loading, onRefresh }: AppShellProps) {
  const signOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    window.location.href = '/login'
  }

  return (
    <div className="flex min-h-dvh min-w-0 flex-col bg-gray-950">
      <div className="brand-stripe safe-x" aria-hidden>
        <span />
        <span />
        <span />
        <span />
      </div>

      <header className="sticky top-0 z-50 border-b border-gray-700/80 bg-gray-900/95 backdrop-blur-lg safe-top safe-x">
        <div className="page-shell">
          <div className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:py-4">
            <div className="flex min-w-0 items-start gap-3 sm:items-center">
              <img
                src="/icons/icon.svg"
                alt=""
                className="h-10 w-10 shrink-0 rounded-xl ring-2 ring-blue-600/30 sm:h-11 sm:w-11"
                width={44}
                height={44}
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="truncate text-lg font-bold tracking-tight text-gray-50 sm:text-xl md:text-2xl">
                    Telemetry Core OS
                  </h1>
                  <LiveBadge isLive={isLive} />
                </div>
                <p className="mt-0.5 truncate text-xs text-gray-400 sm:text-sm">
                  Last 30 days · Updated {formatSyncedAt(syncedAt)}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={onRefresh}
                disabled={loading}
                className="btn-secondary flex-1 sm:flex-none"
                aria-label="Refresh data"
              >
                <RefreshCw className={`h-4 w-4 shrink-0 ${loading ? 'animate-spin' : ''}`} />
                <span>{loading ? 'Refreshing' : 'Refresh'}</span>
              </button>
              <button
                type="button"
                onClick={() => void signOut()}
                className="btn-secondary"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="page-shell flex-1 py-4 sm:py-6 md:py-8 safe-bottom safe-x">{children}</main>

      <footer className="border-t border-gray-700/80 bg-gray-900/50 safe-bottom safe-x">
        <div className="page-shell py-4">
          <div className="flex flex-col items-center justify-between gap-2 text-center text-xs text-gray-500 sm:flex-row sm:text-left">
            <span>Telemetry Core OS v1.0</span>
            <span className="flex flex-wrap items-center justify-center gap-2 sm:justify-end">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-blue-600" aria-hidden />
                Web
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-green-600" aria-hidden />
                Desktop
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-yellow-500" aria-hidden />
                Mobile
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-gray-500" aria-hidden />
                PWA
              </span>
            </span>
          </div>
        </div>
      </footer>
    </div>
  )
}
