-- Run this entire file in Supabase → SQL Editor → New query → Run
-- Project: https://supabase.com/dashboard/project/qdnqxjqqkrpvyxfjjquf/sql/new

-- 1) Ratings table (preferred store)
create table if not exists public.application_ratings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  rater_key text,
  stars integer not null check (stars between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ratings_identity check (
    (user_id is not null and rater_key is null)
    or (user_id is null and rater_key is not null)
  )
);

create unique index if not exists application_ratings_user_id_key
  on public.application_ratings (user_id)
  where user_id is not null;

create unique index if not exists application_ratings_rater_key_key
  on public.application_ratings (rater_key)
  where rater_key is not null;

alter table public.application_ratings enable row level security;

drop policy if exists "anyone can read ratings aggregate" on public.application_ratings;
create policy "anyone can read ratings aggregate"
  on public.application_ratings for select to anon, authenticated using (true);

drop policy if exists "authenticated insert own rating" on public.application_ratings;
create policy "authenticated insert own rating"
  on public.application_ratings for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "authenticated update own rating" on public.application_ratings;
create policy "authenticated update own rating"
  on public.application_ratings for update to authenticated
  using (auth.uid() = user_id);

-- 2) Storage fallback bucket (if table migration is skipped)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('telemetry-ratings', 'telemetry-ratings', false, 524288, array['application/json']::text[])
on conflict (id) do nothing;

drop policy if exists "service role manage telemetry-ratings" on storage.objects;
create policy "service role manage telemetry-ratings"
  on storage.objects for all to service_role
  using (bucket_id = 'telemetry-ratings')
  with check (bucket_id = 'telemetry-ratings');
