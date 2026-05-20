'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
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
import { fetchDailyActivities } from '@/lib/api'
import { AppShell } from '@/components/layout/AppShell'
import { StatCard } from '@/components/ui/StatCard'

const LIVE_POLL_MS = 30_000

type ChartRow = DailyActivity & { label: string }

function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message
  if (typeof err === 'string') return err
  return 'Failed to load telemetry'
}

export function DashboardView() {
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
      const payload = await fetchDailyActivities()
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
        const payload = await fetchDailyActivities()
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
    <AppShell
      isLive={isLive}
      syncedAt={syncedAt}
      loading={loading}
      onRefresh={() => void refresh()}
    >
      {error ? (
        <div className="alert-error mb-6 flex flex-wrap items-center justify-between gap-3" role="alert">
          <div>
            <strong className="text-red-200">Connection error</strong>
            <p className="mt-1 text-sm text-red-100/90">{error}</p>
          </div>
          <button type="button" onClick={() => void refresh()} className="btn-danger">
            Retry
          </button>
        </div>
      ) : null}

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
          value={latest ? `${latest.energy_level}/10` : loading ? '—' : 'No data'}
          hint={latest ? `Focus ${latest.focus_score}/10` : undefined}
        />
      </section>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="card lg:col-span-8">
          <div className="mb-4 flex items-center gap-2">
            <Activity className="text-sky-400" size={18} aria-hidden />
            <h2 className="text-lg font-medium text-slate-100">Activity timeline</h2>
          </div>

          {loading && !rows ? (
            <div className="chart-skeleton" aria-busy="true" aria-label="Loading chart" />
          ) : chartData.length === 0 ? (
            <div className="empty-state">
              <p className="font-medium text-slate-300">No telemetry yet</p>
              <p className="mt-2 max-w-md text-sm text-slate-500">
                Data appears after ingestion via the API or nightly GitHub sync.
              </p>
            </div>
          ) : (
            <div className="h-72 sm:h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
                  <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 11 }} interval="preserveStartEnd" />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} width={40} />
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
                  <Line type="monotone" name="Commits" dataKey="github_commits" stroke="#38bdf8" strokeWidth={2} dot={false} />
                  <Line type="monotone" name="Deep work" dataKey="deep_work_minutes" stroke="#fb923c" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <aside className="card space-y-5 lg:col-span-4">
          <div className="flex items-center gap-3">
            <div className="icon-box">
              <Terminal size={18} className="text-emerald-400" aria-hidden />
            </div>
            <div>
              <h3 className="font-medium text-slate-100">Today&apos;s snapshot</h3>
              <p className="text-sm text-slate-400">Most recent metrics</p>
            </div>
          </div>

          {loading && !latest ? (
            <div className="space-y-2" aria-busy="true">
              <div className="h-4 w-3/4 animate-pulse rounded bg-slate-800" />
              <div className="h-4 w-1/2 animate-pulse rounded bg-slate-800" />
            </div>
          ) : latest ? (
            <dl className="space-y-3 text-sm">
              {[
                ['Date', formatChartDate(latest.date)],
                ['Commits', String(latest.github_commits)],
                ['Deep work', `${latest.deep_work_minutes} min`],
                ['Sleep', `${latest.sleep_hours} h`],
                ['Tasks', String(latest.tasks_completed)],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 border-b border-slate-800/80 pb-2 last:border-0">
                  <dt className="text-slate-400">{label === 'Sleep' ? <span className="inline-flex items-center gap-1"><Moon size={14} /> Sleep</span> : label}</dt>
                  <dd className="font-medium text-slate-100">{value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-sm text-slate-400">Waiting for first telemetry row.</p>
          )}

          <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
            <div className="flex items-start gap-3">
              <Zap className="mt-0.5 shrink-0 text-amber-400" size={18} aria-hidden />
              <div>
                <h4 className="font-semibold text-slate-200">System status</h4>
                <p className="mt-1 text-sm text-slate-400">
                  {error
                    ? 'Check connection and credentials.'
                    : loading
                      ? 'Syncing…'
                      : 'All systems operational.'}
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </AppShell>
  )
}
