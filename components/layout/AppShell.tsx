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
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md safe-top">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <img src="/icons/icon.svg" alt="" className="h-9 w-9 rounded-lg" width={36} height={36} />
              <div>
                <h1 className="text-xl font-semibold tracking-tight text-slate-50 sm:text-2xl">
                  Telemetry Core OS
                </h1>
                <p className="text-xs text-slate-400 sm:text-sm">
                  Last 30 days · {formatSyncedAt(syncedAt)}
                </p>
              </div>
            </div>
            <div className="mt-2 sm:mt-0 sm:hidden">
              <LiveBadge isLive={isLive} />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex">
              <LiveBadge isLive={isLive} />
            </span>
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="btn-secondary"
              aria-label="Refresh data"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{loading ? 'Refreshing' : 'Refresh'}</span>
            </button>
            <button type="button" onClick={() => void signOut()} className="btn-secondary" aria-label="Sign out">
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 safe-bottom">{children}</main>

      <footer className="border-t border-slate-800/80 px-4 py-4 text-center text-xs text-slate-500 safe-bottom">
        Telemetry Core OS v1.0 · Web · Windows · iOS · Android
      </footer>
    </div>
  )
}
