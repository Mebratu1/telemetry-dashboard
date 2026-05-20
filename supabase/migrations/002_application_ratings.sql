-- Application ratings (run after schema.sql in Supabase SQL Editor)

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

create policy "anyone can read ratings aggregate"
  on public.application_ratings
  for select
  to anon, authenticated
  using (true);

create policy "authenticated insert own rating"
  on public.application_ratings
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "authenticated update own rating"
  on public.application_ratings
  for update
  to authenticated
  using (auth.uid() = user_id);
