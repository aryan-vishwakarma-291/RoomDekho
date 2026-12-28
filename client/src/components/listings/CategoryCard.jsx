import { Link } from 'react-router-dom'
import { ArrowRight, BedDouble, Building2, DoorOpen, Home } from 'lucide-react'

const CATEGORY_ICONS = {
  room: DoorOpen,
  pg: BedDouble,
  flat: Home,
  apartment: Building2,
}

const CATEGORY_ACCENTS = {
  room: 'bg-brand-50 text-brand-700 border-brand-200',
  pg: 'bg-amber-50 text-amber-800 border-amber-200',
  flat: 'bg-sky-50 text-sky-700 border-sky-200',
  apartment: 'bg-emerald-50 text-emerald-700 border-emerald-200',
}

export function CategoryCard({ category, count }) {
  const Icon = CATEGORY_ICONS[category.id] || Home
  const accent = CATEGORY_ACCENTS[category.id] || CATEGORY_ACCENTS.room

  return (
    <Link
      to={`/listings?category=${category.id}`}
      className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-card-hover sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div
          className={`flex h-12 w-12 items-center justify-center rounded-xl border ${accent}`}
        >
          <Icon className="h-6 w-6" aria-hidden="true" />
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium tabular-nums text-slate-600">
          {count} {count === 1 ? 'listing' : 'listings'}
        </span>
      </div>

      <h3 className="mt-5 text-lg font-bold text-slate-900 group-hover:text-brand-700 transition-colors">
        {category.label}
      </h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">
        {category.description}
      </p>

      <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700">
        <span>Explore {category.shortLabel.toLowerCase()}s</span>
        <ArrowRight
          className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
          aria-hidden="true"
        />
      </div>
    </Link>
  )
}
