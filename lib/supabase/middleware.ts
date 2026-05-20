import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

type CookieToSet = { name: string; value: string; options?: CookieOptions }

const PUBLIC_API_PREFIXES = [
  '/api/health',
  '/api/telemetry',
  '/api/ratings',
  '/api/daily-activities',
  '/api/admin/migrate-ratings',
  '/api/setup',
]

export async function updateSession(request: NextRequest) {
  const authDisabled = process.env.AUTH_DISABLED === 'true'
  const pathname = request.nextUrl.pathname

  if (authDisabled) {
    return NextResponse.next({ request })
  }

  let supabaseResponse = NextResponse.next({ request })

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !key) {
    return supabaseResponse
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet: CookieToSet[]) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        supabaseResponse = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options),
        )
      },
    },
  })

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const isPublicRoute =
    pathname.startsWith('/login') ||
    pathname.startsWith('/auth') ||
    PUBLIC_API_PREFIXES.some((p) => pathname.startsWith(p)) ||
    pathname === '/manifest.webmanifest'

  if (
    !user &&
    !isPublicRoute &&
    !pathname.startsWith('/_next') &&
    !pathname.startsWith('/icons')
  ) {
    const loginUrl = request.nextUrl.clone()
    loginUrl.pathname = '/login'
    loginUrl.searchParams.set('redirect', pathname)
    return NextResponse.redirect(loginUrl)
  }

  if (user && pathname === '/login') {
    const home = request.nextUrl.clone()
    home.pathname = '/'
    return NextResponse.redirect(home)
  }

  return supabaseResponse
}
