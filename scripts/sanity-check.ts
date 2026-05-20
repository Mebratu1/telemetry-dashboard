import * as fs from 'fs'
import * as path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

function loadDotEnv(filePath: string): Record<string, string> {
  try {
    const src = fs.readFileSync(filePath, 'utf8')
    const lines = src.split(/\r?\n/)
    const out: Record<string, string> = {}
    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('#')) continue
      const idx = trimmed.indexOf('=')
      if (idx === -1) continue
      const key = trimmed.slice(0, idx).trim()
      const val = trimmed.slice(idx + 1).trim()
      out[key] = val
    }
    return out
  } catch {
    return {}
  }
}

const projectRoot = path.resolve(__dirname, '..')
const envFile = path.join(projectRoot, '.env.local')
const fileEnv = loadDotEnv(envFile)

const TELEMETRY_SECRET_TOKEN =
  process.env.TELEMETRY_SECRET_TOKEN || fileEnv.TELEMETRY_SECRET_TOKEN
const DASHBOARD_API_URL =
  process.env.DASHBOARD_API_URL || fileEnv.DASHBOARD_API_URL || 'http://localhost:3000'

if (!TELEMETRY_SECRET_TOKEN) {
  console.error('Missing TELEMETRY_SECRET_TOKEN in environment or .env.local')
  process.exit(2)
}

const payload = {
  date: new Date().toISOString().slice(0, 10),
  github_commits: 3,
  deep_work_minutes: 240,
  sleep_hours: 7.5,
  tasks_completed: 5,
  energy_level: 8,
  focus_score: 9,
}

function parseJsonBody(text: string): unknown {
  try {
    return JSON.parse(text) as unknown
  } catch {
    return text
  }
}

async function main() {
  const url = `${DASHBOARD_API_URL.replace(/\/$/, '')}/api/telemetry`
  console.log('Posting telemetry payload to', url)

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${TELEMETRY_SECRET_TOKEN}`,
      },
      body: JSON.stringify(payload),
    })

    const text = await res.text()
    const body = parseJsonBody(text)

    console.log('Status:', res.status)
    console.log('Response body:', body)
    process.exit(res.ok ? 0 : 1)
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('Request failed:', message)
    console.error('Ensure the dev server is running at', DASHBOARD_API_URL)
    process.exit(1)
  }
}

void main()
