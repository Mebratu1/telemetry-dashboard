import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let adminClient: SupabaseClient | null = null

export function getSupabaseAdmin(): SupabaseClient {
  if (adminClient) return adminClient

  const supabaseUrl = process.env.SUPABASE_URL
  const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseServiceRoleKey) {
    throw new Error(
      'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY (set in .env.local for local dev)',
    )
  }

  if (supabaseServiceRoleKey.startsWith('sb_publishable_')) {
    console.warn(
      '[supabase] SUPABASE_SERVICE_ROLE_KEY looks like a publishable key; use the secret service role key for admin/storage.',
    )
  }

  adminClient = createClient(supabaseUrl, supabaseServiceRoleKey)
  return adminClient
}
