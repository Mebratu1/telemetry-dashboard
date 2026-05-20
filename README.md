# Telemetry Core OS v1.0

Production-ready, cross-platform developer telemetry dashboard. Track GitHub commits, deep work, tasks, sleep, energy, and focus — on **web (PWA)**, **Windows desktop**, **iOS**, and **Android**.

## Platforms

| Platform | How it runs | Build command |
|----------|-------------|---------------|
| Web / PWA | Hosted Next.js | `npm run build` → deploy |
| Windows | Electron shell → your hosted URL | `npm run desktop:pack` |
| iOS | Capacitor WebView → hosted URL | `npm run mobile:ios` |
| Android | Capacitor WebView → hosted URL | `npm run mobile:android` |

Native shells load your deployed app (`NEXT_PUBLIC_APP_URL`). Deploy the web app first, then package desktop/mobile.

## Quick start (local)

1. Copy `env.example` → `.env.local`
2. Run `supabase/schema.sql` in Supabase SQL Editor
3. Enable **Email** auth in Supabase → Authentication → Providers
4. For local testing without login: `AUTH_DISABLED=true` in `.env.local`
5. Install and run:

```bash
npm install
npm run icons
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Environment variables

See `env.example`. Required for production:

- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY`
- `TELEMETRY_SECRET_TOKEN`
- `NEXT_PUBLIC_APP_URL` (production URL for all shells)

## Features

- Secure Supabase Auth (email/password)
- Live dashboard with 30s polling
- Protected `/api/daily-activities` API
- PWA installable on mobile & desktop browsers
- Production security headers & error boundaries
- Nightly GitHub commit sync (`.github/workflows/telemetry-sync.yml`)

## Deploy web app

1. Push to GitHub
2. Import on [Vercel](https://vercel.com/new) → add env vars → Deploy
3. Set `NEXT_PUBLIC_APP_URL` to your Vercel URL and redeploy

## Desktop (Windows)

```bash
# Dev: Next.js + Electron
npm run desktop:dev

# Installer (set APP_URL or NEXT_PUBLIC_APP_URL first)
npm run desktop:pack
```

Output: `dist/desktop/TelemetryCoreOS-Setup-1.0.0.exe`

## Mobile (iOS / Android)

```bash
export CAPACITOR_SERVER_URL=https://your-app.vercel.app
npm run mobile:init    # once
npm run mobile:sync
npm run mobile:android # or mobile:ios (macOS + Xcode)
```

See `store/README.md` for App Store and Play Console checklists.

## API

`POST /api/telemetry` — Bearer `TELEMETRY_SECRET_TOKEN`

```bash
npm run telemetry:test
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server |
| `npm run build` | Production build + icons |
| `npm run release:check` | Lint + build |
| `npm run telemetry:test` | POST sample telemetry |
| `npm run desktop:pack` | Windows installer |
| `npm run mobile:sync` | Sync Capacitor projects |

## Project structure

```
app/           Next.js routes, API, manifest
components/    UI, dashboard, auth, layout
lib/           API client, Supabase SSR
electron/      Windows desktop shell
store/         App store submission guide
supabase/      Database schema
scripts/       Icons, deploy, sanity check
public/icons/  PWA & store assets
```

## License

Private — see repository owner.
