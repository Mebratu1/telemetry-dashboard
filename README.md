# Telemetry Core OS

Next.js dashboard that ingests daily developer metrics (GitHub commits, deep work, sleep, energy, focus) into Supabase and visualizes the trailing 30 days.

## Setup

1. Copy `env.example` to `.env.local` and fill in values from [Supabase](https://supabase.com) Project Settings → API.
2. Run `supabase/schema.sql` in the Supabase SQL editor (creates `daily_activities` + RLS).

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Ingest telemetry

```bash
npm run telemetry:test
```

`POST /api/telemetry` with header `Authorization: Bearer <TELEMETRY_SECRET_TOKEN>` and JSON body:

```json
{
  "date": "2026-05-20",
  "github_commits": 3,
  "deep_work_minutes": 240,
  "tasks_completed": 5,
  "sleep_hours": 7.5,
  "energy_level": 8,
  "focus_score": 9
}
```

## Go live (Vercel)

```bash
npx vercel login
npx vercel link
npx vercel deploy --prod
```

Add every variable from `env.example` in **Vercel → Project → Settings → Environment Variables** (Production). The UI loads data from `/api/daily-activities` and auto-refreshes every 30 seconds.

## GitHub Actions

`.github/workflows/telemetry-sync.yml` runs nightly and posts commit counts to your deployed API. Set repository secrets:

- `DASHBOARD_API_URL` — e.g. `https://your-app.vercel.app`
- `TELEMETRY_SECRET_TOKEN` — same value as on Vercel

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run telemetry:test` | POST sample payload to local API |
| `.\scripts\deploy.ps1` | Deploy to Vercel production (Windows) |
