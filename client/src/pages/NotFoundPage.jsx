import { Compass, Home, Search } from 'lucide-react'
import { Button } from '../components/common/Button'

export function NotFoundPage() {
  return (
    <section className="mx-auto flex min-h-[65dvh] max-w-2xl flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-brand-200 bg-brand-50 text-brand-700 shadow-xs">
        <Compass className="h-8 w-8" aria-hidden="true" />
      </div>

      <p className="mt-5 font-display text-sm font-bold uppercase tracking-widest text-brand-700">
        Error 404
      </p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
        We couldn&apos;t find that page
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600 sm:text-base">
        The link you opened may have moved or isn&apos;t part of the Phase 1
        preview yet. Head back home or browse available sample listings.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Button variant="primary" size="lg" to="/">
          <Home className="h-4 w-4" aria-hidden="true" />
          Back to home
        </Button>
        <Button variant="outline" size="lg" to="/listings">
          <Search className="h-4 w-4" aria-hidden="true" />
          Browse listings
        </Button>
      </div>
    </section>
  )
}
