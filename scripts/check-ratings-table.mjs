import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { createClient } from '@supabase/supabase-js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const envFile = path.join(root, '.env.local')
const env = {}
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const i = t.indexOf('=')
    if (i === -1) continue
    env[t.slice(0, i).trim()] = t.slice(i + 1).trim()
  }
}

const url = env.SUPABASE_URL || process.env.SUPABASE_URL
const key = env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY')
  process.exit(1)
}

const admin = createClient(url, key)
const { error } = await admin.from('application_ratings').select('id').limit(1)

if (!error) {
  console.log('OK: application_ratings table exists')
  process.exit(0)
}

if (error.message.includes('does not exist') || error.code === '42P01') {
  console.log('MISSING: application_ratings table — run migration SQL')
  process.exit(2)
}

console.log('Error:', error.message)
process.exit(1)
