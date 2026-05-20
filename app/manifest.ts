import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Telemetry Core OS',
    short_name: 'Telemetry',
    description: 'Developer telemetry dashboard for commits, deep work, and wellness',
    start_url: '/',
    display: 'standalone',
    background_color: '#0a0f1a',
    theme_color: '#2563eb',
    orientation: 'any',
    categories: ['productivity', 'developer tools', 'utilities'],
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  }
}
