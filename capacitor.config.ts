import type { CapacitorConfig } from '@capacitor/cli'

const serverUrl =
  process.env.CAPACITOR_SERVER_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  'https://your-production-url.vercel.app'

const config: CapacitorConfig = {
  appId: 'com.telemetrycore.os',
  appName: 'Telemetry Core OS',
  webDir: 'public',
  server: {
    url: serverUrl,
    cleartext: serverUrl.startsWith('http://'),
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#020617',
  },
  ios: {
    backgroundColor: '#020617',
    contentInset: 'automatic',
    scrollEnabled: true,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      backgroundColor: '#020617',
      showSpinner: false,
    },
  },
}

export default config
