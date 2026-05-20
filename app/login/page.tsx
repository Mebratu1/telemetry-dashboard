import { LoginForm } from '@/components/auth/LoginForm'

type PageProps = {
  searchParams: Promise<{ redirect?: string; error?: string }>
}

export default async function LoginPage({ searchParams }: PageProps) {
  const params = await searchParams
  const redirectTo = params.redirect ?? '/'
  const authError = params.error === 'auth_callback_failed'

  return (
    <div className="flex min-h-dvh flex-col bg-gray-950 safe-top safe-bottom safe-x">
      <div className="brand-stripe" aria-hidden>
        <span />
        <span />
        <span />
        <span />
      </div>

      <div className="flex flex-1 flex-col items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <div className="w-full max-w-md">
          <div className="mb-8 text-center">
            <img
              src="/icons/icon-192.png"
              alt=""
              className="mx-auto mb-4 h-16 w-16 rounded-2xl shadow-lg ring-2 ring-blue-600/40 sm:h-20 sm:w-20"
              width={80}
              height={80}
            />
            <h1 className="text-2xl font-bold tracking-tight text-gray-50 sm:text-3xl">
              Telemetry Core OS
            </h1>
            <p className="mt-2 text-sm text-gray-400 sm:text-base">
              Sign in to your developer telemetry dashboard
            </p>
            <div className="mt-4 flex justify-center gap-2" aria-hidden>
              <span className="h-2 w-8 rounded-full bg-blue-600" />
              <span className="h-2 w-8 rounded-full bg-green-600" />
              <span className="h-2 w-8 rounded-full bg-yellow-500" />
              <span className="h-2 w-8 rounded-full bg-gray-500" />
            </div>
          </div>

          <div className="card">
            {authError ? (
              <p className="mb-4 rounded-xl border border-yellow-500/40 bg-yellow-500/10 px-3 py-2 text-sm text-yellow-200">
                Sign-in could not be completed. Please try again.
              </p>
            ) : null}
            <LoginForm redirectTo={redirectTo} />
          </div>
        </div>
      </div>
    </div>
  )
}
