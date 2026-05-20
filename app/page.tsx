"use client"

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Activity, Moon, Terminal, Zap } from 'lucide-react'
import { type DailyActivity, formatChartDate } from '@/app/lib/telemetry'

const LIVE_POLL_MS = 30_000

type ChartRow = DailyActivity & { label: string }

type ActivitiesResponse = {
  data: DailyActivity[]
  syncedAt?: string
}

async function loadDailyActivities(): Promise<{
  rows: DailyActivity[]
  syncedAt: string
}> {
  const res = await fetch('/api/daily-activities', { cache: 'no-store' })
  const body = (await res.json().catch(() => ({}))) as ActivitiesResponse & {
    error?: string
    details?: string
  }

  if (!res.ok) {
    throw new Error(body.details || body.error || `Failed to load data (${res.status})`)
  }

  return {
    rows: body.data ?? [],
    syncedAt: body.syncedAt ?? new Date().toISOString(),
  }
}

function StatCard({
  label,
  value,
  hint,
}: {
  label: string
  value: string
  hint?: string
}) {
  return (
    <div className="rounded-lg border border-gray-700/60 bg-gray-800/80 p-4">
      <p className="text-xs uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-slate-100">{value}</p>
      {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
    </div>
  )
}

function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message
  if (typeof err === 'string') return err
  return 'Failed to load telemetry'
}

function formatSyncedAt(iso: string | null): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  })
}

export default function Page() {
  const [rows, setRows] = useState<DailyActivity[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [syncedAt, setSyncedAt] = useState<string | null>(null)
  const [isLive, setIsLive] = useState(true)

  const applyPayload = useCallback((payload: { rows: DailyActivity[]; syncedAt: string }) => {
    setRows(payload.rows)
    setSyncedAt(payload.syncedAt)
    setError(null)
  }, [])

  const refresh = useCallback(async (options?: { silent?: boolean }) => {
    const silent = options?.silent ?? false
    if (!silent) setLoading(true)
    try {
      const payload = await loadDailyActivities()
      applyPayload(payload)
      setIsLive(true)
    } catch (err: unknown) {
      console.error(err)
      setError(errorMessage(err))
      setRows(null)
      setIsLive(false)
    } finally {
      if (!silent) setLoading(false)
    }
  }, [applyPayload])

  useEffect(() => {
    let cancelled = false

    const run = async (silent: boolean) => {
      if (!silent && !cancelled) setLoading(true)
      try {
        const payload = await loadDailyActivities()
        if (!cancelled) {
          applyPayload(payload)
          setIsLive(true)
        }
      } catch (err: unknown) {
        console.error(err)
        if (!cancelled) {
          setError(errorMessage(err))
          setRows(null)
          setIsLive(false)
        }
      } finally {
        if (!silent && !cancelled) setLoading(false)
      }
    }

    void run(false)
    const interval = window.setInterval(() => {
      if (!document.hidden) void run(true)
    }, LIVE_POLL_MS)

    const onVisible = () => {
      if (document.visibilityState === 'visible') void run(true)
    }
    document.addEventListener('visibilitychange', onVisible)

    return () => {
      cancelled = true
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [applyPayload])

  const chartData = useMemo<ChartRow[]>(
    () =>
      (rows ?? []).map((row) => ({
        ...row,
        label: formatChartDate(row.date),
      })),
    [rows],
  )

  const latest = rows?.length ? rows[rows.length - 1] : null
  const totals = useMemo(() => {
    if (!rows?.length) return null
    return {
      commits: rows.reduce((sum, r) => sum + r.github_commits, 0),
      deepWork: rows.reduce((sum, r) => sum + r.deep_work_minutes, 0),
      tasks: rows.reduce((sum, r) => sum + r.tasks_completed, 0),
    }
  }, [rows])

  return (
    <div className="min-h-screen bg-gray-950 p-6 text-slate-100">
      <header className="mx-auto mb-8 flex max-w-7xl flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-semibold tracking-tight">Telemetry Core OS</h1>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                isLive
                  ? 'bg-emerald-950 text-emerald-300 ring-1 ring-emerald-800'
                  : 'bg-amber-950 text-amber-300 ring-1 ring-amber-800'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${isLive ? 'animate-pulse bg-emerald-400' : 'bg-amber-400'}`}
              />
              {isLive ? 'Live' : 'Offline'}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Developer dashboard — last 30 days · updated {formatSyncedAt(syncedAt)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refresh()}
          disabled={loading}
          className="rounded-md border border-gray-600 bg-gray-800 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </header>

      {error ? (
        <div className="mx-auto mb-6 max-w-7xl rounded-lg border border-red-800 bg-red-950/60 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <strong className="text-red-200">Connection error</strong>
              <p className="mt-1 text-sm text-red-100/90">{error}</p>
            </div>
            <button
              type="button"
              onClick={() => void refresh()}
              className="rounded-md bg-red-900 px-3 py-1.5 text-sm hover:bg-red-800"
            >
              Retry
            </button>
          </div>
        </div>
      ) : null}

      <main className="mx-auto max-w-7xl space-y-6">
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Commits (30d)"
            value={totals ? String(totals.commits) : loading ? '—' : '0'}
            hint="GitHub activity ingested nightly"
          />
          <StatCard
            label="Deep work (30d)"
            value={totals ? `${totals.deepWork} min` : loading ? '—' : '0 min'}
            hint="Focused minutes logged"
          />
          <StatCard
            label="Tasks (30d)"
            value={totals ? String(totals.tasks) : loading ? '—' : '0'}
          />
          <StatCard
            label="Latest energy"
            value={
              latest ? `${latest.energy_level}/10` : loading ? '—' : 'No data yet'
            }
            hint={latest ? `Focus ${latest.focus_score}/10` : undefined}
          />
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section className="rounded-xl border border-gray-800 bg-gray-900 p-5 lg:col-span-8">
            <div className="mb-4 flex items-center gap-2">
              <Activity className="text-sky-400" size={18} />
              <h2 className="text-lg font-medium">Activity timeline</h2>
            </div>

            {loading ? (
              <div className="h-80 animate-pulse rounded-lg bg-gray-800" />
            ) : chartData.length === 0 ? (
              <div className="flex h-80 flex-col items-center justify-center rounded-lg border border-dashed border-gray-700 text-center text-slate-400">
                <p>No telemetry for the last 30 days.</p>
                <p className="mt-2 text-sm">
                  POST to <code className="text-slate-300">/api/telemetry</code> or run{' '}
                  <code className="text-slate-300">npm run telemetry:test</code>.
                </p>
              </div>
            ) : (
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
                    <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{
                        background: '#0f172a',
                        border: '1px solid #334155',
                        borderRadius: 8,
                      }}
                      labelFormatter={(_, payload) =>
                        payload?.[0]?.payload?.date
                          ? formatChartDate(String(payload[0].payload.date))
                          : ''
                      }
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      name="Commits"
                      dataKey="github_commits"
                      stroke="#60a5fa"
                      strokeWidth={2}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      name="Deep work (min)"
                      dataKey="deep_work_minutes"
                      stroke="#f97316"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          <aside className="space-y-4 rounded-xl border border-gray-800 bg-gray-900 p-5 lg:col-span-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-gray-800 p-2">
                <Terminal size={18} className="text-emerald-400" />
              </div>
              <div>
                <h3 className="font-medium">Cognitive sidebar</h3>
                <p className="text-sm text-slate-400">Latest day snapshot</p>
              </div>
            </div>

            {loading ? (
              <div className="space-y-2">
                <div className="h-4 w-3/4 animate-pulse rounded bg-gray-800" />
                <div className="h-4 w-1/2 animate-pulse rounded bg-gray-800" />
              </div>
            ) : latest ? (
              <dl className="space-y-3 text-sm text-slate-300">
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-400">Date</dt>
                  <dd className="font-medium text-slate-100">{formatChartDate(latest.date)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-400">Commits</dt>
                  <dd>{latest.github_commits}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-400">Deep work</dt>
                  <dd>{latest.deep_work_minutes} min</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="flex items-center gap-1.5 text-slate-400">
                    <Moon size={14} /> Sleep
                  </dt>
                  <dd>{latest.sleep_hours} h</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-400">Tasks done</dt>
                  <dd>{latest.tasks_completed}</dd>
                </div>
              </dl>
            ) : (
              <p className="text-sm text-slate-400">Waiting for first telemetry row.</p>
            )}

            <div className="flex items-start gap-3 rounded-lg border border-gray-800 bg-gray-950/50 p-3">
              <Zap size={18} className="mt-0.5 shrink-0 text-amber-400" />
              <div>
                <h4 className="font-semibold text-slate-200">Alerts</h4>
                <p className="text-sm text-slate-400">
                  {error
                    ? 'Ingestion or read path needs attention.'
                    : loading
                      ? 'Checking data pipeline…'
                      : 'No critical alerts — data flowing normally.'}
                </p>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  )
}
