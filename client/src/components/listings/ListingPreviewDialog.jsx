import { useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  MapPin,
  MessageSquare,
  Phone,
  ShieldCheck,
  User,
  X,
} from 'lucide-react'
import { usePreviewUI } from '../../context/PreviewUIContext'
import {
  AVAILABILITY_META,
  CATEGORY_META,
  formatINR,
} from '../../utils/format'
import { getListingImageUrls } from '../../utils/listingValidation'
import { Badge } from '../common/Badge'
import { Button } from '../common/Button'

export function ListingPreviewDialog({ listing, onClose }) {
  const { openNotice } = usePreviewUI()
  const dialogRef = useRef(null)
  const headingId = useId()
  const [activeIndex, setActiveIndex] = useState(0)
  const imageUrls = useMemo(
    () => (listing ? getListingImageUrls(listing) : []),
    [listing],
  )
  const safeIndex = activeIndex < imageUrls.length ? activeIndex : 0

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (listing && !dialog.open) {
      dialog.showModal()
    } else if (!listing && dialog.open) {
      dialog.close()
    }
  }, [listing])

  const category = listing ? CATEGORY_META[listing.category] || CATEGORY_META.room : null
  const availability = listing
    ? AVAILABILITY_META[listing.availabilityStatus] || AVAILABILITY_META.available
    : null

  const handleClose = () => {
    setActiveIndex(0)
    onClose()
  }

  const triggerPhaseNotice = (feature) => {
    handleClose()
    openNotice({
      phase: 'Sample Preview',
      title: `${feature} requires a live listing`,
      message:
        'This homepage card is a sample preview. Open Browse Rooms to view live listings, submit enquiries, save favourites, and message property owners in real time. Enquiries never change availability automatically.',
    })
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={headingId}
      onClose={handleClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          handleClose()
        }
      }}
      className="m-auto max-h-[92dvh] w-[min(94dvw,44rem)] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl"
    >
      {listing ? (
        <div>
          <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100">
            <img
              src={imageUrls[safeIndex]}
              alt={listing.imageAlt || `${listing.title} photo ${safeIndex + 1}`}
              className="h-full w-full object-cover"
            />
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close listing preview"
              autoFocus
              className="absolute top-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-slate-800 shadow-md hover:bg-white"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            {imageUrls.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex((prev) => (prev - 1 + imageUrls.length) % imageUrls.length)
                  }
                  aria-label="Previous photo"
                  className="absolute top-1/2 left-3 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-md hover:bg-white"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex((prev) => (prev + 1) % imageUrls.length)
                  }
                  aria-label="Next photo"
                  className="absolute top-1/2 right-3 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-md hover:bg-white"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
                <span className="absolute right-3 bottom-3 rounded-full bg-slate-900/75 px-2.5 py-1 text-xs font-medium tabular-nums text-white">
                  {safeIndex + 1} / {imageUrls.length}
                </span>
              </>
            ) : null}
            <div className="absolute bottom-3 left-3 flex flex-wrap gap-2">
              <Badge tone="neutral">{category.label}</Badge>
              <Badge tone={availability.tone} showStatusIcon>
                {availability.label}
              </Badge>
            </div>
          </div>

          {imageUrls.length > 1 ? (
            <div className="flex gap-2 overflow-x-auto border-b border-slate-100 bg-slate-50 px-5 py-3">
              {imageUrls.map((url, idx) => (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`View photo ${idx + 1}`}
                  aria-current={idx === safeIndex ? 'true' : undefined}
                  className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition-colors ${
                    idx === safeIndex
                      ? 'border-brand-600 ring-1 ring-brand-600'
                      : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={url}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          ) : null}

          <div className="p-5 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2
                  id={headingId}
                  className="text-xl font-bold text-slate-900 sm:text-2xl"
                >
                  {listing.title}
                </h2>
                <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-600">
                  <MapPin
                    className="h-4 w-4 shrink-0 text-brand-600"
                    aria-hidden="true"
                  />
                  <span>
                    {listing.locality}, {listing.city}
                  </span>
                </p>
              </div>
              <div className="shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 sm:text-right">
                <p className="text-xl font-bold tabular-nums text-slate-900">
                  {formatINR(listing.monthlyRent)}
                  <span className="text-xs font-medium text-slate-500">/mo</span>
                </p>
                <p className="text-xs text-slate-600 tabular-nums">
                  Deposit: {formatINR(listing.securityDeposit)}
                </p>
              </div>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              {listing.description}
            </p>

            {/* Facilities */}
            <div className="mt-5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Facilities included
              </h3>
              <ul className="mt-2.5 flex flex-wrap gap-2">
                {listing.facilities.map((facility) => (
                  <li
                    key={facility}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700"
                  >
                    <CheckCircle2
                      className="h-3.5 w-3.5 text-brand-600"
                      aria-hidden="true"
                    />
                    {facility}
                  </li>
                ))}
              </ul>
            </div>

            {/* Sample owner card */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 text-brand-800">
                  <User className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {listing.ownerName}
                  </p>
                  <p className="inline-flex items-center gap-1 text-xs text-slate-600">
                    <ShieldCheck
                      className="h-3.5 w-3.5 text-emerald-600"
                      aria-hidden="true"
                    />
                    Sample owner profile (placeholder)
                  </p>
                </div>
              </div>
              <span className="text-xs font-medium text-slate-500">
                {listing.furnishing}
              </span>
            </div>

            {/* Sample preview banner */}
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900">
              <Info
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <p>
                <strong>Sample preview card:</strong> Browse live listings on{' '}
                <strong>Browse Rooms</strong> to open full property details,
                send enquiries, and chat directly with owners. RoomDekho has no
                online payment or automatic booking confirmation.
              </p>
            </div>

            {/* Actions */}
            <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => triggerPhaseNotice('Phone contact')}
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                Call owner
              </Button>
              <Button
                variant="primary"
                onClick={() => triggerPhaseNotice('Direct enquiry & chat')}
              >
                <MessageSquare className="h-4 w-4" aria-hidden="true" />
                Send enquiry
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </dialog>
  )
}
