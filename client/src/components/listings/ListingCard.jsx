import { Heart, MapPin, ShieldCheck } from 'lucide-react'
import { usePreviewUI } from '../../context/PreviewUIContext'
import {
  AVAILABILITY_META,
  CATEGORY_META,
  formatINR,
} from '../../utils/format'
import { Badge } from '../common/Badge'

export function ListingCard({ listing }) {
  const { openNotice, openListingPreview } = usePreviewUI()
  const category = CATEGORY_META[listing.category] || CATEGORY_META.room
  const availability =
    AVAILABILITY_META[listing.availabilityStatus] || AVAILABILITY_META.available

  const handleSaveClick = (event) => {
    event.stopPropagation()
    openNotice({
      phase: 'Phase 2 & 4 Feature',
      title: 'Sign in required to save favourites',
      message:
        'Persistent favourites linked to your renter account will be enabled once Firebase Authentication (Phase 2) and the Favourites API (Phase 4) are connected.',
    })
  }

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-card-hover">
      {/* Image Header */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
        <img
          src={listing.image}
          alt={listing.imageAlt}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />

        {/* Top badges */}
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2">
          <Badge tone="neutral">{category.shortLabel}</Badge>
          {listing.isFeatured ? (
            <Badge tone="amber">Featured</Badge>
          ) : null}
        </div>

        {/* Save favourite button */}
        <button
          type="button"
          onClick={handleSaveClick}
          aria-label={`Save ${listing.title} to favourites`}
          className="absolute top-3 right-3 flex h-10 w-10 items-center justify-center rounded-full border border-white/60 bg-white/92 text-slate-700 shadow-xs backdrop-blur-xs transition-colors hover:bg-white hover:text-rose-600"
        >
          <Heart className="h-4.5 w-4.5" aria-hidden="true" />
        </button>

        {/* Bottom-left availability pill */}
        <div className="absolute bottom-3 left-3">
          <Badge tone={availability.tone} showStatusIcon>
            {availability.label}
          </Badge>
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-lg font-bold tabular-nums text-slate-900">
            {formatINR(listing.monthlyRent)}
            <span className="text-xs font-medium text-slate-500">/mo</span>
          </p>
          <span className="text-xs font-medium text-slate-500 tabular-nums">
            Deposit {formatINR(listing.securityDeposit)}
          </span>
        </div>

        <h3 className="mt-2 line-clamp-2 text-base font-semibold leading-snug text-slate-900">
          {listing.title}
        </h3>

        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-600">
          <MapPin className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
          <span className="truncate">
            {listing.locality}, {listing.city}
          </span>
        </p>

        {/* Top 3 facilities */}
        <ul
          aria-label="Key facilities"
          className="mt-3.5 mb-4 flex flex-wrap gap-1.5"
        >
          {listing.facilities.slice(0, 3).map((facility) => (
            <li
              key={facility}
              className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
            >
              {facility}
            </li>
          ))}
        </ul>

        {/* Footer row */}
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 truncate">
            <ShieldCheck
              className="h-4 w-4 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <span className="truncate">{listing.ownerName}</span>
          </span>
          <button
            type="button"
            onClick={() => openListingPreview(listing)}
            className="inline-flex min-h-9 shrink-0 items-center rounded-lg border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800 transition-colors hover:bg-brand-100"
          >
            Preview details
          </button>
        </div>
      </div>
    </article>
  )
}
