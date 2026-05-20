export type DailyActivity = {
  date: string
  deep_work_minutes: number
  github_commits: number
  tasks_completed: number
  sleep_hours: number
  energy_level: number
  focus_score: number
}

export type TelemetryPayload = {
  date?: string
  deep_work_minutes: number
  github_commits: number
  tasks_completed: number
  sleep_hours: number
  energy_level: number
  focus_score: number
}

export function formatChartDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  if (!year || !month || !day) return isoDate
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })
}

export function trailingDateRange(days: number): { from: string; to: string } {
  const to = new Date()
  const from = new Date(to)
  from.setDate(from.getDate() - (days - 1))
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  }
}

export function validateTelemetryPayload(
  body: unknown,
): { ok: true; payload: TelemetryPayload & { date: string } } | { ok: false; errors: string[] } {
  if (!body || typeof body !== 'object') {
    return { ok: false, errors: ['Request body must be a JSON object'] }
  }

  const record = body as Record<string, unknown>
  const errors: string[] = []

  const toNumber = (value: unknown) =>
    value === null || value === undefined ? NaN : Number(value)

  const deep = toNumber(record.deep_work_minutes)
  const commits = toNumber(record.github_commits)
  const tasks = toNumber(record.tasks_completed)
  const sleep = toNumber(record.sleep_hours)
  const energy = toNumber(record.energy_level)
  const focus = toNumber(record.focus_score)

  if (!Number.isFinite(deep) || !Number.isInteger(deep) || deep < 0) {
    errors.push('deep_work_minutes must be a non-negative integer')
  }
  if (!Number.isFinite(commits) || !Number.isInteger(commits) || commits < 0) {
    errors.push('github_commits must be a non-negative integer')
  }
  if (!Number.isFinite(tasks) || !Number.isInteger(tasks) || tasks < 0) {
    errors.push('tasks_completed must be a non-negative integer')
  }
  if (!Number.isFinite(sleep) || sleep < 0) {
    errors.push('sleep_hours must be a non-negative number')
  }
  if (!Number.isFinite(energy) || !Number.isInteger(energy) || energy < 1 || energy > 10) {
    errors.push('energy_level must be an integer between 1 and 10')
  }
  if (!Number.isFinite(focus) || !Number.isInteger(focus) || focus < 1 || focus > 10) {
    errors.push('focus_score must be an integer between 1 and 10')
  }

  const dateStr = formatDateUTC(
    typeof record.date === 'string' ? record.date : undefined,
  )
  if (!dateStr) errors.push('date must be a valid ISO date string when provided')

  if (errors.length) return { ok: false, errors }

  return {
    ok: true,
    payload: {
      date: dateStr!,
      deep_work_minutes: deep,
      github_commits: commits,
      tasks_completed: tasks,
      sleep_hours: sleep,
      energy_level: energy,
      focus_score: focus,
    },
  }
}

export function formatDateUTC(input?: string): string | null {
  if (input) {
    const d = new Date(input)
    if (Number.isNaN(d.getTime())) return null
    return d.toISOString().slice(0, 10)
  }
  return new Date().toISOString().slice(0, 10)
}
