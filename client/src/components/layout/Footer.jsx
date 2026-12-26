import { Link } from 'react-router-dom'
import { Home, ShieldCheck } from 'lucide-react'
import { CATEGORY_OPTIONS } from '../../utils/format'

const CURRENT_YEAR = new Date().getFullYear()

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white text-slate-600">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Summary */}
          <div className="lg:col-span-1">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 text-slate-900"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white">
                <Home className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="font-display text-lg font-extrabold tracking-tight">
                Room<span className="text-brand-600">Dekho</span>
              </span>
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              An enquiry-based rental marketplace helping renters discover rooms,
              PGs, flats, and apartments directly from property owners.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Zero online booking fees</span>
            </div>
          </div>

          {/* Categories */}
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Property Categories
            </h2>
            <nav aria-label="Property categories" className="mt-4">
              <ul className="space-y-2.5 text-sm">
                {CATEGORY_OPTIONS.map((category) => (
                  <li key={category.id}>
                    <Link
                      to={`/listings?category=${category.id}`}
                      className="inline-flex py-0.5 text-slate-600 hover:text-brand-700 transition-colors"
                    >
                      {category.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          {/* Navigation */}
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Explore</h2>
            <nav aria-label="Footer navigation" className="mt-4">
              <ul className="space-y-2.5 text-sm">
                <li>
                  <Link
                    to="/"
                    className="inline-flex py-0.5 text-slate-600 hover:text-brand-700 transition-colors"
                  >
                    Home
                  </Link>
                </li>
                <li>
                  <Link
                    to="/listings"
                    className="inline-flex py-0.5 text-slate-600 hover:text-brand-700 transition-colors"
                  >
                    Browse All Listings
                  </Link>
                </li>
                <li>
                  <Link
                    to="/#categories"
                    className="inline-flex py-0.5 text-slate-600 hover:text-brand-700 transition-colors"
                  >
                    Categories
                  </Link>
                </li>
                <li>
                  <Link
                    to="/#how-it-works"
                    className="inline-flex py-0.5 text-slate-600 hover:text-brand-700 transition-colors"
                  >
                    How It Works
                  </Link>
                </li>
              </ul>
            </nav>
          </div>

          {/* Honest MVP Note */}
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Platform Notice
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              RoomDekho is strictly enquiry-based. Enquiries never change a
              listing&apos;s availability automatically — owners update status
              manually. Always inspect a property in person before paying any
              rent or deposit off-platform.
            </p>
            <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
              <strong>Safety Tip:</strong> Verify listing details, inspect the
              property in person, and avoid sending advance payments before
              meeting the owner.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>© {CURRENT_YEAR} RoomDekho. Built as an enquiry-based rental marketplace MVP.</p>
          <p>React + Vite + Tailwind CSS · Express + MongoDB + Socket.IO</p>
        </div>
      </div>
    </footer>
  )
}
