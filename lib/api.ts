import type { DailyActivity } from '@/app/lib/telemetry'

export type ActivitiesResponse = {
  data: DailyActivity[]
  syncedAt?: string
}

export function getApiBaseUrl(): string {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '')
  }
  if (typeof window !== 'undefined') {
    return ''
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`
  }
  return 'http://localhost:3000'
}

export async function fetchDailyActivities(): Promise<{
  rows: DailyActivity[]
  syncedAt: string
}> {
  const base = getApiBaseUrl()
  const path = '/api/daily-activities'
  const url = base ? `${base.replace(/\/$/, '')}${path}` : path

  const res = await fetch(url, {
    cache: 'no-store',
    credentials: 'include',
  })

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
