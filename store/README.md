# App store distribution

Telemetry Core OS ships as a **hosted Next.js app** wrapped for each platform. Build the web app first, deploy to Vercel (or your host), then package native shells.

## Prerequisites

- Production URL in `NEXT_PUBLIC_APP_URL`
- Supabase Auth enabled (Email provider in Authentication → Providers)
- Icons: `npm run icons`
- Privacy policy URL (required for stores)

## iOS (App Store)

1. macOS with Xcode 15+
2. Apple Developer account ($99/year)
3. `npm run mobile:init` (once)
4. Set `CAPACITOR_SERVER_URL` to production URL
5. `npm run mobile:sync`
6. `npm run mobile:ios` → Xcode → Signing & Capabilities
7. Archive → Distribute App → App Store Connect
8. App Store Connect: screenshots (6.7", 6.5", 5.5"), description, category **Productivity**

Bundle ID: `com.telemetrycore.os` (match `capacitor.config.ts`)

## Android (Google Play)

1. Android Studio with SDK 34+
2. Play Console developer account ($25 one-time)
3. `npm run mobile:sync`
4. `npm run mobile:android` → Build → Generate signed bundle (AAB)
5. Play Console: store listing, content rating, data safety form

## Windows (Microsoft Store optional)

1. `npm run desktop:pack` → installer in `dist/desktop/`
2. For Microsoft Store: wrap with MSIX using [MSIX Packaging Tool](https://learn.microsoft.com/windows/msix/) or distribute `.exe` directly

## PWA (no store)

Users install from the browser (Chrome → Install app, Edge, Safari Add to Home Screen).

## Versioning

Bump `version` in `package.json` for each store submission. Keep `NEXT_PUBLIC_APP_URL` pointed at the same production deployment.
