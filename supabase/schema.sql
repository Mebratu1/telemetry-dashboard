-- Run in Supabase SQL Editor (Dashboard → SQL → New query)

create table if not exists public.daily_activities (
  date date primary key,
  deep_work_minutes integer not null default 0 check (deep_work_minutes >= 0),
  github_commits integer not null default 0 check (github_commits >= 0),
  tasks_completed integer not null default 0 check (tasks_completed >= 0),
  sleep_hours numeric(4, 1) not null default 0 check (sleep_hours >= 0),
  energy_level integer not null check (energy_level between 1 and 10),
  focus_score integer not null check (focus_score between 1 and 10),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.daily_activities enable row level security;

-- Enable Email auth in Supabase Dashboard → Authentication → Providers

-- Optional: allow authenticated users to read (API uses service role by default)
create policy "authenticated read daily_activities"
  on public.daily_activities
  for select
  to authenticated
  using (true);

-- Application ratings: see supabase/migrations/002_application_ratings.sql
