/**
 * Runs application_ratings migration against Supabase Postgres.
 * Requires DATABASE_URL in .env.local (Supabase → Project Settings → Database → Connection string URI)
 * Or: SUPABASE_DB_URL
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(__dirname, '..')

function loadEnv() {
  const file = path.join(root, '.env.local')
  if (!fs.existsSync(file)) return {}
  const out = {}
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const i = t.indexOf('=')
    if (i === -1) continue
    out[t.slice(0, i).trim()] = t.slice(i + 1).trim().replace(/^["']|["']$/g, '')
  }
  return out
}

const env = { ...loadEnv(), ...process.env }
const connectionString = env.DATABASE_URL || env.SUPABASE_DB_URL

if (!connectionString) {
  console.error(
    'Missing DATABASE_URL in .env.local.\n' +
      'Add it from Supabase → Project Settings → Database → Connection string (URI).\n' +
      'Then run: node scripts/migrate-ratings.mjs',
  )
  process.exit(1)
}

const sql = fs.readFileSync(
  path.join(root, 'supabase/migrations/002_application_ratings.sql'),
  'utf8',
)

const { default: pg } = await import('pg')
const client = new pg.Client({
  connectionString,
  ssl: { rejectUnauthorized: false },
})

try {
  await client.connect()
  console.log('Connected. Running application_ratings migration…')
  await client.query(sql)
  const { rows } = await client.query(
    `select count(*)::int as n from information_schema.tables where table_schema = 'public' and table_name = 'application_ratings'`,
  )
  console.log('Migration OK. Table exists:', rows[0]?.n === 1)
} catch (err) {
  console.error('Migration failed:', err.message)
  process.exit(1)
} finally {
  await client.end()
}
