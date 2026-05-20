import { LoginForm } from '@/components/auth/LoginForm'

type PageProps = {
  searchParams: Promise<{ redirect?: string; error?: string }>
}

export default async function LoginPage({ searchParams }: PageProps) {
  const params = await searchParams
  const redirectTo = params.redirect ?? '/'
  const authError = params.error === 'auth_callback_failed'

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4 py-12 safe-top safe-bottom">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <img
            src="/icons/icon-192.png"
            alt=""
            className="mx-auto mb-4 h-16 w-16 rounded-2xl shadow-lg shadow-sky-500/20"
            width={64}
            height={64}
          />
          <h1 className="text-2xl font-semibold tracking-tight text-slate-50">Telemetry Core OS</h1>
          <p className="mt-2 text-sm text-slate-400">
            Sign in to access your developer telemetry dashboard
          </p>
        </div>

        <div className="card">
          {authError ? (
            <p className="mb-4 rounded-lg border border-red-800 bg-red-950/50 px-3 py-2 text-sm text-red-200">
              Sign-in could not be completed. Please try again.
            </p>
          ) : null}
          <LoginForm redirectTo={redirectTo} />
        </div>
      </div>
    </div>
  )
}
