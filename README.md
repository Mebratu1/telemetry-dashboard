# Telemetry Core OS v1.0

Cross-platform developer telemetry dashboard — commits, deep work, sleep, energy, and focus. **Web (PWA)**, **Windows**, **iOS**, and **Android**.

**Live app:** https://telemetry-dashboard-ten.vercel.app

## Quick start (local)

```bash
npm install
cp env.example .env.local   # fill Supabase + telemetry secrets
npm run icons
npm run dev
```

Open http://localhost:3000

## Production checklist

### 1. Supabase database

Run once in [Supabase SQL Editor](https://supabase.com/dashboard/project/qdnqxjqqkrpvyxfjjquf/sql/new):

Copy all of `supabase/enable-ratings-production.sql` → **Run**.

Or locally (with `DATABASE_URL` in `.env.local`):

```bash
npm run enable:ratings
```

This creates `application_ratings` and the `telemetry-ratings` storage bucket.

### 2. Vercel environment variables

| Variable | Required |
|----------|----------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes |
| `SUPABASE_URL` | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes |
| `TELEMETRY_SECRET_TOKEN` | Yes |
| `NEXT_PUBLIC_APP_URL` | Yes — `https://telemetry-dashboard-ten.vercel.app` |
| `DASHBOARD_API_URL` | Yes — same as app URL |
| `AUTH_DISABLED` | `true` for open access, `false` for login |
| `DATABASE_URL` | Optional — enables auto schema setup via `/api/setup` |

### 3. Deploy

```bash
npx vercel deploy --prod --yes
```

Or redeploy from the [Vercel dashboard](https://vercel.com/tegmeb29-7751s-projects/telemetry-dashboard).

Turn off **Deployment Protection** for Production if preview URLs require Vercel login.

### 4. Verify

```bash
npm run setup:production
```

Or manually:

```bash
curl https://telemetry-dashboard-ten.vercel.app/api/health
curl "https://telemetry-dashboard-ten.vercel.app/api/ratings?raterKey=test-rater-key-12345678"
```

## Features

- Live dashboard (30s refresh)
- Application ratings (1–5 stars + feedback)
- Protected telemetry ingestion API
- Supabase Auth (optional via `AUTH_DISABLED`)
- PWA installable · Windows Electron · iOS/Android Capacitor shells

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run release:check` | Lint + build |
| `npm run telemetry:test` | POST sample telemetry |
| `npm run setup:production` | Verify live deployment |
| `npm run desktop:pack` | Windows installer |

## API

- `GET /api/health` — service status
- `GET /api/daily-activities` — trailing 30 days
- `GET/POST /api/ratings` — application ratings
- `POST /api/telemetry` — ingest (Bearer `TELEMETRY_SECRET_TOKEN`)
- `POST /api/setup` — schema migration (Bearer token + `DATABASE_URL`)

## Project structure

```
app/           Next.js routes & API
components/    UI, dashboard, ratings, layout
lib/           Supabase, API client, DB helpers
supabase/      SQL schema & production enablement
electron/      Windows desktop shell
store/         App store guides
```
