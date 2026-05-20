/**
 * Production setup: migrate ratings schema + verify endpoints.
 * Requires TELEMETRY_SECRET_TOKEN and DASHBOARD_API_URL in .env.local
 * Optional: DATABASE_URL for automatic SQL (else run enable-ratings-production.sql manually)
 */
import { readFileSync, existsSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

function loadEnv() {
  const file = resolve(root, '.env.local')
  if (!existsSync(file)) return
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const i = t.indexOf('=')
    if (i > 0) process.env[t.slice(0, i).trim()] = t.slice(i + 1).trim()
  }
}

loadEnv()

const base =
  process.env.DASHBOARD_API_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  'https://telemetry-dashboard-ten.vercel.app'
const token = process.env.TELEMETRY_SECRET_TOKEN

if (!token) {
  console.error('Missing TELEMETRY_SECRET_TOKEN')
  process.exit(1)
}

async function main() {
  const headers = { Authorization: `Bearer ${token}` }

  console.log('Checking setup status…')
  const statusRes = await fetch(`${base.replace(/\/$/, '')}/api/setup`)
  console.log('GET /api/setup', statusRes.status, await statusRes.json())

  if (process.env.DATABASE_URL || process.env.SUPABASE_DB_URL) {
    console.log('Running schema migration…')
    const migRes = await fetch(`${base.replace(/\/$/, '')}/api/setup`, {
      method: 'POST',
      headers,
    })
    console.log('POST /api/setup', migRes.status, await migRes.json())
  } else {
    console.log('\nNo DATABASE_URL — run supabase/enable-ratings-production.sql in Supabase SQL Editor.')
  }

  const ratingsRes = await fetch(
    `${base.replace(/\/$/, '')}/api/ratings?raterKey=setup-verify-key-12345678`,
  )
  const ratingsBody = await ratingsRes.json()
  console.log('GET /api/ratings', ratingsRes.status, ratingsBody)

  const healthRes = await fetch(`${base.replace(/\/$/, '')}/api/health`)
  console.log('GET /api/health', healthRes.status, await healthRes.json())

  process.exit(ratingsRes.ok && healthRes.ok ? 0 : 1)
}

void main()
