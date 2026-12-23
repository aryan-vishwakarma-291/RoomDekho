import { AlertTriangle, Home } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

export function AuthCardLayout({ title, subtitle, children, footer }) {
  const { isConfigured } = useAuth()

  return (
    <section className="hero-surface flex min-h-[calc(100dvh-10rem)] items-center justify-center px-4 py-12 sm:px-6 lg:py-16">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 rounded-xl text-slate-900 hover:opacity-90"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow-xs">
              <Home className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-display text-xl font-extrabold tracking-tight">
              Room<span className="text-brand-600">Dekho</span>
            </span>
          </Link>
          <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {subtitle}
            </p>
          ) : null}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-7">
          {!isConfigured ? (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900"
            >
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <p>
                <strong>Firebase client config missing:</strong> Copy{' '}
                <code>client/.env.example</code> to <code>client/.env</code> and
                fill in your <code>VITE_FIREBASE_*</code> keys, then restart the
                Vite dev server.
              </p>
            </div>
          ) : null}

          {children}
        </div>

        {footer ? (
          <div className="mt-5 text-center text-sm text-slate-600">{footer}</div>
        ) : null}
      </div>
    </section>
  )
}
