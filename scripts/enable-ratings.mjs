/**
 * Enable ratings persistence (table + storage bucket).
 * Option A: DATABASE_URL in .env.local → runs migration automatically.
 * Option B: Copy SQL to Supabase SQL Editor (printed below).
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const sqlPath = path.join(root, 'supabase', 'enable-ratings-production.sql')
const projectRef = 'qdnqxjqqkrpvyxfjjquf'
const editorUrl = `https://supabase.com/dashboard/project/${projectRef}/sql/new`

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

if (env.SUPABASE_SERVICE_ROLE_KEY?.startsWith('sb_publishable_')) {
  console.warn(
    'Warning: SUPABASE_SERVICE_ROLE_KEY looks like a publishable key.\n' +
      'Use the secret service role key from Supabase → Project Settings → API.\n',
  )
}

if (connectionString) {
  const { default: pg } = await import('pg')
  const client = new pg.Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
  })
  try {
    await client.connect()
    console.log('Running enable-ratings-production.sql…')
    await client.query(fs.readFileSync(sqlPath, 'utf8'))
    const { rows } = await client.query(
      `select count(*)::int as n from information_schema.tables where table_schema = 'public' and table_name = 'application_ratings'`,
    )
    console.log('Done. application_ratings exists:', rows[0]?.n === 1)
    process.exit(0)
  } catch (err) {
    console.error('Migration failed:', err.message)
    process.exit(1)
  } finally {
    await client.end()
  }
}

console.log('Ratings storage is not set up yet.\n')
console.log('1. Open Supabase SQL Editor:')
console.log(`   ${editorUrl}\n`)
console.log('2. Paste the contents of:')
console.log(`   ${sqlPath}\n`)
console.log('3. Click Run\n')
console.log('Optional: add DATABASE_URL to .env.local and Vercel, then re-run:')
console.log('   npm run enable:ratings\n')
process.exit(2)
