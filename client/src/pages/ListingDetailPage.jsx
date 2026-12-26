import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Expand,
  Flag,
  MapPin,
  RefreshCw,
  ShieldCheck,
  User,
  X,
} from 'lucide-react'
import { LoadingScreen } from '../components/auth/LoadingScreen'
import { Badge } from '../components/common/Badge'
import { Button } from '../components/common/Button'
import { EmptyState } from '../components/common/EmptyState'
import { EnquiryForm } from '../components/enquiries/EnquiryForm'
import { FavoriteButton } from '../components/listings/FavoriteButton'
import { ReportDialog } from '../components/reports/ReportDialog'
import { fetchListingById } from '../services/api'
import {
  AVAILABILITY_META,
  CATEGORY_META,
  formatINR,
} from '../utils/format'
import {
  formatFacilityLabel,
  getListingImageUrls,
} from '../utils/listingValidation'

export function ListingDetailPage() {
  const { id } = useParams()
  const [listing, setListing] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [retryCount, setRetryCount] = useState(0)

  const lightboxRef = useRef(null)

  useEffect(() => {
    let cancelled = false

    async function loadListing() {
      try {
        const data = await fetchListingById(id)
        if (!cancelled) {
          setListing(data)
          setNotFound(false)
          setError('')
          setActiveIndex(0)
          if (data?.title) {
            document.title = `${data.title} | RoomDekho`
          }
        }
      } catch (err) {
        if (!cancelled) {
          setListing(null)
          if (err?.status === 404 || err?.status === 400) {
            setNotFound(true)
            setError('')
          } else {
            setNotFound(false)
            setError(err?.message || 'Could not load listing details.')
          }
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadListing()
    return () => {
      cancelled = true
    }
  }, [id, retryCount])

  useEffect(() => {
    const dialog = lightboxRef.current
    if (!dialog) return

    if (lightboxOpen && !dialog.open) {
      dialog.showModal()
    } else if (!lightboxOpen && dialog.open) {
      dialog.close()
    }
  }, [lightboxOpen])

  const imageUrls = useMemo(
    () => (listing ? getListingImageUrls(listing) : []),
    [listing],
  )
  const hasRealImages = Boolean(listing?.images?.length)
  const safeIndex = activeIndex < imageUrls.length ? activeIndex : 0

  const handlePrev = useCallback(() => {
    if (imageUrls.length <= 1) return
    setActiveIndex((prev) => (prev - 1 + imageUrls.length) % imageUrls.length)
  }, [imageUrls.length])

  const handleNext = useCallback(() => {
    if (imageUrls.length <= 1) return
    setActiveIndex((prev) => (prev + 1) % imageUrls.length)
  }, [imageUrls.length])

  const handleRetry = () => {
    setLoading(true)
    setError('')
    setNotFound(false)
    setRetryCount((prev) => prev + 1)
  }

  if (loading) {
    return <LoadingScreen message="Loading listing details..." />
  }

  if (notFound) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <EmptyState
          title="Listing not found"
          description="This property listing may have been removed, hidden, or the link may be invalid."
          actionLabel="Browse listings"
          actionTo="/listings"
        />
      </section>
    )
  }

  if (error) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-900"
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              className="mt-0.5 h-5 w-5 shrink-0 text-rose-600"
              aria-hidden="true"
            />
            <div>
              <h1 className="text-lg font-bold">Could not load this listing</h1>
              <p className="mt-1 text-sm text-rose-800">{error}</p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button variant="primary" size="sm" onClick={handleRetry}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Try again
            </Button>
            <Button variant="outline" size="sm" to="/listings">
              Back to listings
            </Button>
          </div>
        </div>
      </section>
    )
  }

  if (!listing) {
    return null
  }

  const category = CATEGORY_META[listing.category] || CATEGORY_META.room
  const availability =
    AVAILABILITY_META[listing.availabilityStatus] || AVAILABILITY_META.available
  const listedDate = listing.createdAt
    ? new Date(listing.createdAt).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : ''

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Back navigation */}
      <Link
        to="/listings"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to listings</span>
      </Link>

      {/* Main Layout */}
      <div className="mt-5 grid gap-8 lg:grid-cols-[1fr_22rem] lg:items-start">
        {/* Left Column: Gallery + Details */}
        <div className="min-w-0 space-y-6">
          {/* Image Gallery */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
              <img
                src={imageUrls[safeIndex]}
                alt={`${listing.title} — photo ${safeIndex + 1} of ${imageUrls.length}`}
                className="h-full w-full object-cover"
              />

              {/* Top overlay badges */}
              <div className="absolute top-3 left-3 flex flex-wrap gap-2">
                <Badge tone="neutral">{category.label}</Badge>
                <Badge tone={availability.tone} showStatusIcon>
                  {availability.label}
                </Badge>
              </div>

              {/* Lightbox expand trigger */}
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label="Open full-size photo viewer"
                className="absolute top-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/92 text-slate-800 shadow-md backdrop-blur-xs transition-colors hover:bg-white"
              >
                <Expand className="h-4.5 w-4.5" aria-hidden="true" />
              </button>

              {/* Prev / Next arrows */}
              {imageUrls.length > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Previous photo"
                    className="absolute top-1/2 left-3 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/92 text-slate-900 shadow-md backdrop-blur-xs transition-colors hover:bg-white"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Next photo"
                    className="absolute top-1/2 right-3 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/92 text-slate-900 shadow-md backdrop-blur-xs transition-colors hover:bg-white"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <span className="absolute right-3 bottom-3 rounded-full bg-slate-900/75 px-3 py-1 text-xs font-semibold tabular-nums text-white">
                    {safeIndex + 1} / {imageUrls.length}
                  </span>
                </>
              ) : null}

              {!hasRealImages ? (
                <span className="absolute bottom-3 left-3 rounded-full bg-slate-900/75 px-3 py-1 text-xs font-medium text-white">
                  Placeholder photo
                </span>
              ) : null}
            </div>

            {/* Thumbnail Strip */}
            {imageUrls.length > 1 ? (
              <div className="flex gap-2.5 overflow-x-auto border-t border-slate-100 bg-slate-50 p-3 sm:p-4">
                {imageUrls.map((url, idx) => (
                  <button
                    key={`${url}-${idx}`}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`View photo ${idx + 1}`}
                    aria-current={idx === safeIndex ? 'true' : undefined}
                    className={`h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                      idx === safeIndex
                        ? 'border-brand-600 ring-1 ring-brand-600 opacity-100'
                        : 'border-transparent opacity-70 hover:opacity-100'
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
          </div>

          {/* Title, Location & Meta */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="brand">{category.label}</Badge>
              <Badge tone={availability.tone} showStatusIcon>
                {availability.label}
              </Badge>
            </div>

            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {listing.title}
            </h1>

            <p className="mt-2.5 flex items-start gap-2 text-sm text-slate-600 sm:text-base">
              <MapPin
                className="mt-0.5 h-4.5 w-4.5 shrink-0 text-brand-600"
                aria-hidden="true"
              />
              <span>
                {listing.location?.locality}, {listing.location?.city}
                {listing.location?.address ? (
                  <span className="text-slate-500">
                    {' '}
                    · {listing.location.address}
                  </span>
                ) : null}
              </span>
            </p>

            {listedDate ? (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <CalendarClock className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Listed on {listedDate}</span>
              </p>
            ) : null}
          </div>

          {/* Description */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
            <h2 className="text-lg font-bold text-slate-900">
              About this property
            </h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700 sm:text-base">
              {listing.description}
            </p>
          </div>

          {/* Facilities */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
            <h2 className="text-lg font-bold text-slate-900">Facilities</h2>
            {listing.facilities?.length > 0 ? (
              <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                {listing.facilities.map((facility) => (
                  <li
                    key={facility}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-800"
                  >
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-brand-600"
                      aria-hidden="true"
                    />
                    <span>{formatFacilityLabel(facility)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-slate-500">
                No specific facilities listed by the owner yet.
              </p>
            )}
          </div>
        </div>

        {/* Right Sticky Summary Panel */}
        <aside aria-label="Pricing and owner summary" className="space-y-5 lg:sticky lg:top-24">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Monthly Rent
            </p>
            <p className="mt-1 text-3xl font-extrabold tabular-nums text-slate-900">
              {formatINR(listing.rent)}
              <span className="text-sm font-medium text-slate-500">/mo</span>
            </p>

            <dl className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-sm">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-600">Security Deposit</dt>
                <dd className="font-semibold tabular-nums text-slate-900">
                  {formatINR(listing.deposit)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-600">Category</dt>
                <dd className="font-semibold text-slate-900">{category.shortLabel}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-600">Availability</dt>
                <dd>
                  <Badge tone={availability.tone} showStatusIcon>
                    {availability.label}
                  </Badge>
                </dd>
              </div>
            </dl>

            <p className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-600">
              {availability.description} RoomDekho is strictly enquiry-based — no
              online payments or automatic bookings.
            </p>

            <div className="mt-4 space-y-2.5">
              <FavoriteButton
                listingId={listing.id}
                listingTitle={listing.title}
                variant="button"
              />
              <Button variant="outline" to="/listings" className="w-full">
                Browse more listings
              </Button>
            </div>
          </div>

          {/* Public Owner Summary */}
          {listing.owner ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Listed by
              </h2>
              <div className="mt-3 flex items-center gap-3">
                {listing.owner.avatarUrl ? (
                  <img
                    src={listing.owner.avatarUrl}
                    alt={listing.owner.fullName}
                    className="h-12 w-12 rounded-full border border-slate-200 object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                    <User className="h-6 w-6" aria-hidden="true" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate text-base font-bold text-slate-900">
                    {listing.owner.fullName}
                  </p>
                  <p className="inline-flex items-center gap-1 text-xs text-slate-600">
                    <ShieldCheck
                      className="h-3.5 w-3.5 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                    <span>
                      Property Owner
                      {listing.owner.city ? ` · ${listing.owner.city}` : ''}
                    </span>
                  </p>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-500">
                Submit an enquiry below to start a direct conversation and chat
                in real time with this property owner.
              </p>
            </div>
          ) : null}

          <EnquiryForm listingId={listing.id} listingTitle={listing.title} />

          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-rose-700"
            >
              <Flag className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Report this listing</span>
            </button>
          </div>
        </aside>
      </div>

      <ReportDialog
        open={reportOpen}
        targetType="listing"
        targetId={listing.id}
        targetLabel={listing.title}
        onClose={() => setReportOpen(false)}
      />

      {/* Full-size Photo Lightbox */}
      <dialog
        ref={lightboxRef}
        aria-label="Full-size photo viewer"
        onClose={() => setLightboxOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            setLightboxOpen(false)
          }
        }}
        className="m-auto w-[min(96dvw,64rem)] max-w-none rounded-2xl border border-slate-700 bg-slate-950 p-0 text-white shadow-2xl"
      >
        {lightboxOpen ? (
          <div className="relative flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
              <span className="text-xs font-semibold tabular-nums text-slate-200">
                Photo {safeIndex + 1} of {imageUrls.length}
              </span>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Close photo viewer"
                autoFocus
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="relative flex max-h-[80dvh] items-center justify-center bg-black p-2">
              <img
                src={imageUrls[safeIndex]}
                alt={`${listing.title} — photo ${safeIndex + 1}`}
                className="max-h-[76dvh] w-auto max-w-full rounded-lg object-contain"
              />
              {imageUrls.length > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Previous photo"
                    className="absolute top-1/2 left-4 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-lg hover:bg-white"
                  >
                    <ChevronLeft className="h-6 w-6" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Next photo"
                    className="absolute top-1/2 right-4 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-lg hover:bg-white"
                  >
                    <ChevronRight className="h-6 w-6" aria-hidden="true" />
                  </button>
                </>
              ) : null}
            </div>
          </div>
        ) : null}
      </dialog>
    </section>
  )
}
