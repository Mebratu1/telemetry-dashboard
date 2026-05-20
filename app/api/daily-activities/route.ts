import { NextResponse } from 'next/server'
import { trailingDateRange } from '@/app/lib/telemetry'
import { getSupabaseAdmin } from '@/app/utils/supabase'
import { createClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  if (process.env.AUTH_DISABLED !== 'true') {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
  }

  const { from } = trailingDateRange(30)

  const { data, error } = await getSupabaseAdmin()
    .from('daily_activities')
    .select(
      'date,deep_work_minutes,github_commits,tasks_completed,sleep_hours,energy_level,focus_score',
    )
    .gte('date', from)
    .order('date', { ascending: true })

  if (error) {
    return NextResponse.json(
      { error: 'Database error', details: error.message },
      { status: 500 },
    )
  }

  return NextResponse.json(
    { data: data ?? [], syncedAt: new Date().toISOString() },
    {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    },
  )
}
