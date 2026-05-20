import * as fs from 'fs'
import * as path from 'path'

function loadEnv(filePath: string) {
  if (!fs.existsSync(filePath)) return {}
  const out: Record<string, string> = {}
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const i = t.indexOf('=')
    if (i === -1) continue
    out[t.slice(0, i).trim()] = t.slice(i + 1).trim().replace(/^["']|["']$/g, '')
  }
  return out
}

import { fileURLToPath } from 'url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const env = { ...loadEnv(path.join(root, '.env.local')), ...process.env }

const base =
  env.DASHBOARD_API_URL || env.NEXT_PUBLIC_APP_URL || 'https://telemetry-dashboard-ten.vercel.app'
const token = env.TELEMETRY_SECRET_TOKEN

if (!token) {
  console.error('Missing TELEMETRY_SECRET_TOKEN in .env.local')
  process.exit(1)
}

const url = `${base.replace(/\/$/, '')}/api/admin/migrate-ratings`

async function main() {
  console.log('Running ratings migration on', url)
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  })
  const body = await res.json().catch(() => ({}))
  console.log('Status:', res.status)
  console.log('Response:', body)
  process.exit(res.ok ? 0 : 1)
}

void main()
