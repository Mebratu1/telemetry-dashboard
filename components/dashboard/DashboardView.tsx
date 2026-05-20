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
import { MainContentGrid, PageLayout, StatsGrid } from '@/components/layout/PageLayout'
import { AppRatingPanel } from '@/components/rating/AppRatingPanel'
import { StatCard } from '@/components/ui/StatCard'
import { formatRatingAverage, type RatingsSummary } from '@/app/lib/ratings'

const LIVE_POLL_MS = 30_000

const CHART_COLORS = {
  blue: '#3b82f6',
  green: '#22c55e',
  yellow: '#eab308',
  gray: '#64748b',
  grid: '#334155',
  tooltipBg: '#0f172a',
  tooltipBorder: '#475569',
}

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
  const [appRatingAvg, setAppRatingAvg] = useState<number | null>(null)
  const [appRatingCount, setAppRatingCount] = useState(0)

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

    const loadAppRating = async () => {
      try {
        const raterKey =
          typeof window !== 'undefined' ? localStorage.getItem('telemetry-rater-key') : null
        const url = raterKey
          ? `/api/ratings?raterKey=${encodeURIComponent(raterKey)}`
          : '/api/ratings'
        const res = await fetch(url, { cache: 'no-store', credentials: 'include' })
        if (res.ok) {
          const body = (await res.json()) as { average: number; count: number }
          if (!cancelled) {
            setAppRatingAvg(body.average)
            setAppRatingCount(body.count)
          }
        }
      } catch {
        /* non-blocking */
      }
    }
    void loadAppRating()

    const onRatingsUpdated = (e: Event) => {
      const detail = (e as CustomEvent<RatingsSummary>).detail
      if (detail) {
        setAppRatingAvg(detail.average)
        setAppRatingCount(detail.count)
      } else {
        void loadAppRating()
      }
    }
    window.addEventListener('telemetry-ratings-updated', onRatingsUpdated)

    return () => {
      cancelled = true
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('telemetry-ratings-updated', onRatingsUpdated)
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
      <PageLayout>
        {error ? (
          <div className="alert-error flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between" role="alert">
            <div>
              <strong className="text-yellow-300">Connection error</strong>
              <p className="mt-1 text-sm text-gray-300">{error}</p>
            </div>
            <button type="button" onClick={() => void refresh()} className="btn-danger shrink-0">
              Retry
            </button>
          </div>
        ) : null}

        <StatsGrid>
          <StatCard
            variant="blue"
            label="Commits (30d)"
            value={totals ? String(totals.commits) : loading ? '—' : '0'}
            hint="GitHub activity ingested nightly"
          />
          <StatCard
            variant="green"
            label="Deep work (30d)"
            value={totals ? `${totals.deepWork} min` : loading ? '—' : '0 min'}
            hint="Focused minutes logged"
          />
          <StatCard
            variant="yellow"
            label="Tasks (30d)"
            value={totals ? String(totals.tasks) : loading ? '—' : '0'}
            hint="Completed work items"
          />
          <StatCard
            variant="gray"
            label="Latest energy"
            value={latest ? `${latest.energy_level}/10` : loading ? '—' : 'No data'}
            hint={latest ? `Focus ${latest.focus_score}/10` : undefined}
          />
          <StatCard
            variant="yellow"
            label="App rating"
            value={
              appRatingCount > 0 && appRatingAvg !== null
                ? `${formatRatingAverage(appRatingAvg)} ★`
                : loading
                  ? '—'
                  : 'New'
            }
            hint={
              appRatingCount > 0
                ? `${appRatingCount} user ${appRatingCount === 1 ? 'review' : 'reviews'}`
                : 'Rate the app in the sidebar'
            }
          />
        </StatsGrid>

        <MainContentGrid>
          <section className="card min-w-0 lg:col-span-8">
            <div className="mb-4 flex items-center gap-2 border-b border-gray-700/60 pb-3">
              <div className="icon-box icon-box--blue">
                <Activity size={18} aria-hidden />
              </div>
              <h2 className="text-base font-semibold text-gray-50 sm:text-lg">Activity timeline</h2>
            </div>

            {loading && !rows ? (
              <div className="chart-skeleton" aria-busy="true" aria-label="Loading chart" />
            ) : chartData.length === 0 ? (
              <div className="empty-state">
                <p className="font-medium text-gray-300">No telemetry yet</p>
                <p className="mt-2 max-w-md text-sm text-gray-500">
                  Data appears after ingestion via the API or nightly GitHub sync.
                </p>
              </div>
            ) : (
              <div className="h-64 w-full min-h-[16rem] sm:h-72 md:h-80">
                <ResponsiveContainer width="100%" height="100%" minHeight={256}>
                  <LineChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: CHART_COLORS.gray, fontSize: 10 }}
                      interval="preserveStartEnd"
                      minTickGap={24}
                    />
                    <YAxis tick={{ fill: CHART_COLORS.gray, fontSize: 10 }} width={36} />
                    <Tooltip
                      contentStyle={{
                        background: CHART_COLORS.tooltipBg,
                        border: `1px solid ${CHART_COLORS.tooltipBorder}`,
                        borderRadius: 12,
                        fontSize: 13,
                      }}
                      labelFormatter={(_, payload) =>
                        payload?.[0]?.payload?.date
                          ? formatChartDate(String(payload[0].payload.date))
                          : ''
                      }
                    />
                    <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                    <Line
                      type="monotone"
                      name="Commits"
                      dataKey="github_commits"
                      stroke={CHART_COLORS.blue}
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 4 }}
                    />
                    <Line
                      type="monotone"
                      name="Deep work"
                      dataKey="deep_work_minutes"
                      stroke={CHART_COLORS.green}
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          <aside className="card min-w-0 space-y-5 lg:col-span-4">
            <div className="flex items-center gap-3 border-b border-gray-700/60 pb-3">
              <div className="icon-box icon-box--green">
                <Terminal size={18} aria-hidden />
              </div>
              <div>
                <h3 className="font-semibold text-gray-50">Today&apos;s snapshot</h3>
                <p className="text-sm text-gray-400">Most recent metrics</p>
              </div>
            </div>

            {loading && !latest ? (
              <div className="space-y-2" aria-busy="true">
                <div className="h-4 w-3/4 animate-pulse rounded-lg bg-gray-700" />
                <div className="h-4 w-1/2 animate-pulse rounded-lg bg-gray-700" />
              </div>
            ) : latest ? (
              <dl className="space-y-0 text-sm">
                {[
                  { label: 'Date', value: formatChartDate(latest.date), color: 'text-gray-300' },
                  { label: 'Commits', value: String(latest.github_commits), color: 'text-blue-400' },
                  { label: 'Deep work', value: `${latest.deep_work_minutes} min`, color: 'text-green-400' },
                  {
                    label: 'Sleep',
                    value: `${latest.sleep_hours} h`,
                    color: 'text-yellow-400',
                    icon: <Moon size={14} className="inline" />,
                  },
                  { label: 'Tasks', value: String(latest.tasks_completed), color: 'text-gray-300' },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex justify-between gap-3 border-b border-gray-700/50 py-3 last:border-0"
                  >
                    <dt className="flex items-center gap-1 text-gray-400">
                      {'icon' in row && row.icon}
                      {row.label}
                    </dt>
                    <dd className={`font-semibold ${row.color}`}>{row.value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-sm text-gray-400">Waiting for first telemetry row.</p>
            )}

            <div className="rounded-xl border border-gray-700 bg-gray-800/50 p-4">
              <div className="flex items-start gap-3">
                <div className="icon-box icon-box--yellow shrink-0">
                  <Zap size={18} aria-hidden />
                </div>
                <div>
                  <h4 className="font-semibold text-gray-100">System status</h4>
                  <p className="mt-1 text-sm text-gray-400">
                    {error
                      ? 'Check connection and credentials.'
                      : loading
                        ? 'Syncing…'
                        : 'All systems operational.'}
                  </p>
                </div>
              </div>
            </div>

            <AppRatingPanel />
          </aside>
        </MainContentGrid>
      </PageLayout>
    </AppShell>
  )
}
