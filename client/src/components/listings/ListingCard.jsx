import { Link } from 'react-router-dom'
import { MapPin, ShieldCheck } from 'lucide-react'
import { usePreviewUI } from '../../context/PreviewUIContext'
import {
  AVAILABILITY_META,
  CATEGORY_META,
  formatINR,
} from '../../utils/format'
import {
  formatFacilityLabel,
  getListingImageUrls,
} from '../../utils/listingValidation'
import { Badge } from '../common/Badge'
import { FavoriteButton } from './FavoriteButton'

export function ListingCard({ listing, linkToDetails = false, onFavoriteToggled }) {
  const { openListingPreview } = usePreviewUI()
  const category = CATEGORY_META[listing.category] || CATEGORY_META.room
  const availability =
    AVAILABILITY_META[listing.availabilityStatus] || AVAILABILITY_META.available
  const imageUrls = getListingImageUrls(listing)
  const coverImage = imageUrls[0]

  // Support both live API shape (rent/deposit/location/owner) and HomePage sample shape.
  const rent = listing.rent ?? listing.monthlyRent
  const deposit = listing.deposit ?? listing.securityDeposit
  const locality = listing.location?.locality ?? listing.locality ?? ''
  const city = listing.location?.city ?? listing.city ?? ''
  const ownerName = listing.owner?.fullName ?? listing.ownerName ?? 'Property Owner'
  const facilities = Array.isArray(listing.facilities) ? listing.facilities : []
  const detailPath = `/listings/${listing.id}`
  const useDetailRoute = linkToDetails || Boolean(listing.location)

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-card-hover">
      {/* Image Header */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
        {useDetailRoute ? (
          <Link to={detailPath} className="block h-full w-full">
            <img
              src={coverImage}
              alt={listing.imageAlt || listing.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          </Link>
        ) : (
          <img
            src={coverImage}
            alt={listing.imageAlt || listing.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        )}

        {/* Top badges */}
        <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-2">
          <Badge tone="neutral">{category.shortLabel}</Badge>
          {listing.isFeatured ? <Badge tone="amber">Featured</Badge> : null}
        </div>

        {/* Save favourite button */}
        <FavoriteButton
          listingId={listing.id}
          listingTitle={listing.title}
          onToggled={onFavoriteToggled}
          className="absolute top-3 right-3"
        />

        {/* Bottom-left availability pill */}
        <div className="pointer-events-none absolute bottom-3 left-3">
          <Badge tone={availability.tone} showStatusIcon>
            {availability.label}
          </Badge>
        </div>

        {imageUrls.length > 1 ? (
          <span className="pointer-events-none absolute right-3 bottom-3 rounded-full bg-slate-900/75 px-2.5 py-1 text-[11px] font-medium tabular-nums text-white">
            {imageUrls.length} photos
          </span>
        ) : null}
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-lg font-bold tabular-nums text-slate-900">
            {formatINR(rent)}
            <span className="text-xs font-medium text-slate-500">/mo</span>
          </p>
          <span className="text-xs font-medium text-slate-500 tabular-nums">
            Deposit {formatINR(deposit)}
          </span>
        </div>

        <h3 className="mt-2 line-clamp-2 text-base font-semibold leading-snug text-slate-900">
          {useDetailRoute ? (
            <Link
              to={detailPath}
              className="hover:text-brand-700 transition-colors"
            >
              {listing.title}
            </Link>
          ) : (
            listing.title
          )}
        </h3>

        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-600">
          <MapPin className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
          <span className="truncate">
            {locality}, {city}
          </span>
        </p>

        {/* Top 3 facilities */}
        <ul
          aria-label="Key facilities"
          className="mt-3.5 mb-4 flex flex-wrap gap-1.5"
        >
          {facilities.slice(0, 3).map((facility) => (
            <li
              key={facility}
              className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
            >
              {formatFacilityLabel(facility)}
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
            <span className="truncate">{ownerName}</span>
          </span>
          {useDetailRoute ? (
            <Link
              to={detailPath}
              className="inline-flex min-h-9 shrink-0 items-center rounded-lg border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800 transition-colors hover:bg-brand-100"
            >
              View details
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => openListingPreview(listing)}
              className="inline-flex min-h-9 shrink-0 items-center rounded-lg border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800 transition-colors hover:bg-brand-100"
            >
              Preview details
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
