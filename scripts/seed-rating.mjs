import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { createClient } from '@supabase/supabase-js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const env = {}
for (const line of fs.readFileSync(path.join(root, '.env.local'), 'utf8').split(/\r?\n/)) {
  const t = line.trim()
  if (!t || t.startsWith('#')) continue
  const i = t.indexOf('=')
  if (i > 0) env[t.slice(0, i).trim()] = t.slice(i + 1).trim()
}

const admin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)
const BUCKET = 'telemetry-ratings'
const STORE_PATH = 'ratings-store.json'

const ratings = [
  {
    user_id: null,
    rater_key: 'seed-rater-001',
    stars: 5,
    comment: 'Excellent dashboard',
    updated_at: new Date().toISOString(),
  },
]

const { data: buckets } = await admin.storage.listBuckets()
if (!buckets?.some((b) => b.name === BUCKET)) {
  const { error: createErr } = await admin.storage.createBucket(BUCKET, { public: false })
  if (createErr) {
    console.error('Create bucket failed:', createErr.message)
    process.exit(1)
  }
  await new Promise((r) => setTimeout(r, 1500))
}

const body = JSON.stringify({ ratings })
const { error } = await admin.storage.from(BUCKET).upload(STORE_PATH, body, {
  contentType: 'application/json',
  upsert: true,
})

if (error) {
  console.error('Failed:', error.message)
  process.exit(1)
}

console.log('Seeded ratings to Supabase Storage bucket:', BUCKET)
