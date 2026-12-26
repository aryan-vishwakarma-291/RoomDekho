import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Pencil,
  PlusCircle,
  RefreshCw,
  Trash2,
} from 'lucide-react'
import { Badge } from '../components/common/Badge'
import { Button } from '../components/common/Button'
import { ConfirmDialog } from '../components/common/ConfirmDialog'
import { EmptyState } from '../components/common/EmptyState'
import { SkeletonCard } from '../components/common/SkeletonCard'
import { OwnerEnquiriesSection } from '../components/owner/OwnerEnquiriesSection'
import { useAuth } from '../context/AuthContext'
import {
  deleteListing,
  fetchMyListings,
  updateListingAvailability,
} from '../services/api'
import { AVAILABILITY_META, CATEGORY_META, formatINR } from '../utils/format'
import {
  AVAILABILITY_OPTIONS,
  getListingPlaceholderImage,
} from '../utils/listingValidation'

export function OwnerDashboardPage() {
  const { getIdToken, userProfile } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const [listings, setListings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState(
    location.state?.flashMessage || '',
  )
  const [updatingId, setUpdatingId] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  // Clear flash message from browser history state once read.
  useEffect(() => {
    if (location.state?.flashMessage) {
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.pathname, location.state, navigate])

  const loadListings = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const token = await getIdToken()
      const items = await fetchMyListings(token)
      setListings(items)
    } catch (err) {
      setError(err.message || 'Could not load your listings.')
    } finally {
      setLoading(false)
    }
  }, [getIdToken])

  useEffect(() => {
    let cancelled = false

    async function fetchInitial() {
      try {
        const token = await getIdToken()
        const items = await fetchMyListings(token)
        if (!cancelled) {
          setListings(items)
          setError('')
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Could not load your listings.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    fetchInitial()
    return () => {
      cancelled = true
    }
  }, [getIdToken])

  const stats = useMemo(() => {
    return listings.reduce(
      (acc, item) => {
        acc.total += 1
        if (item.availabilityStatus === 'available') acc.available += 1
        else if (item.availabilityStatus === 'occupied') acc.occupied += 1
        else if (item.availabilityStatus === 'paused') acc.paused += 1
        return acc
      },
      { total: 0, available: 0, occupied: 0, paused: 0 },
    )
  }, [listings])

  const handleAvailabilityChange = async (listing, nextStatus) => {
    if (listing.availabilityStatus === nextStatus) return
    setError('')
    setSuccessMessage('')
    setUpdatingId(listing.id)

    try {
      const token = await getIdToken()
      const updated = await updateListingAvailability(token, listing.id, nextStatus)
      setListings((prev) =>
        prev.map((item) => (item.id === listing.id ? { ...item, ...updated } : item)),
      )
      setSuccessMessage(
        `"${listing.title}" marked as ${AVAILABILITY_META[nextStatus]?.label || nextStatus}.`,
      )
    } catch (err) {
      setError(err.message || 'Failed to update availability status.')
    } finally {
      setUpdatingId(null)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setError('')
    setSuccessMessage('')
    setDeleting(true)

    try {
      const token = await getIdToken()
      await deleteListing(token, deleteTarget.id)
      setListings((prev) => prev.filter((item) => item.id !== deleteTarget.id))
      setSuccessMessage(`Deleted "${deleteTarget.title}".`)
      setDeleteTarget(null)
    } catch (err) {
      setError(err.message || 'Failed to delete listing.')
      setDeleteTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
            Owner Dashboard
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Manage your listings
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Welcome{userProfile?.fullName ? `, ${userProfile.fullName}` : ''}. Publish
            properties and control room availability manually.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="md"
            onClick={loadListings}
            disabled={loading}
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </Button>
          <Button variant="primary" size="md" to="/owner/listings/new">
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <span>Create listing</span>
          </Button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="mt-7 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Total listings', value: stats.total, accent: 'text-slate-900' },
          { label: 'Available', value: stats.available, accent: 'text-emerald-700' },
          { label: 'Occupied', value: stats.occupied, accent: 'text-rose-700' },
          { label: 'Paused', value: stats.paused, accent: 'text-amber-700' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:p-5"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {kpi.label}
            </p>
            <p className={`mt-2 font-display text-2xl font-extrabold tabular-nums sm:text-3xl ${kpi.accent}`}>
              {loading ? '—' : kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Feedback Alerts */}
      {successMessage ? (
        <div
          role="status"
          aria-live="polite"
          className="mt-6 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>{successMessage}</span>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <Button variant="outline" size="sm" onClick={loadListings}>
            Retry
          </Button>
        </div>
      ) : null}

      {/* Content */}
      <div className="mt-8">
        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : listings.length === 0 ? (
          <EmptyState
            title="You have not published any listings yet"
            description="Create your first room, PG, flat, or apartment listing to start receiving direct enquiries."
            actionLabel="Create your first listing"
            actionTo="/owner/listings/new"
          />
        ) : (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((listing) => {
              const category = CATEGORY_META[listing.category] || CATEGORY_META.room
              const availability =
                AVAILABILITY_META[listing.availabilityStatus] ||
                AVAILABILITY_META.available
              const isBusy = updatingId === listing.id
              const imageUrl =
                listing.images?.[0]?.url || getListingPlaceholderImage(listing.category)

              return (
                <li key={listing.id} className="h-full">
                  <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
                      <img
                        src={imageUrl}
                        alt={`${listing.title} placeholder`}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute top-3 left-3 flex flex-wrap gap-2">
                        <Badge tone="neutral">{category.shortLabel}</Badge>
                        {listing.moderationStatus !== 'active' ? (
                          <Badge tone="occupied">
                            Moderation: {listing.moderationStatus}
                          </Badge>
                        ) : null}
                      </div>
                      {!listing.images?.length ? (
                        <span className="absolute right-3 bottom-3 rounded-full bg-slate-900/75 px-2.5 py-1 text-[11px] font-medium text-white">
                          Placeholder photo
                        </span>
                      ) : listing.images.length > 1 ? (
                        <span className="absolute right-3 bottom-3 rounded-full bg-slate-900/75 px-2.5 py-1 text-[11px] font-medium tabular-nums text-white">
                          {listing.images.length} photos
                        </span>
                      ) : null}
                      <div className="absolute bottom-3 left-3">
                        <Badge tone={availability.tone} showStatusIcon>
                          {availability.label}
                        </Badge>
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col p-4 sm:p-5">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-lg font-bold tabular-nums text-slate-900">
                          {formatINR(listing.rent)}
                          <span className="text-xs font-medium text-slate-500">/mo</span>
                        </p>
                        <span className="text-xs font-medium tabular-nums text-slate-500">
                          Deposit {formatINR(listing.deposit)}
                        </span>
                      </div>

                      <h2 className="mt-2 line-clamp-2 text-base font-semibold leading-snug text-slate-900">
                        {listing.title}
                      </h2>

                      <p className="mt-1.5 mb-4 flex items-center gap-1.5 text-sm text-slate-600">
                        <MapPin
                          className="h-4 w-4 shrink-0 text-brand-600"
                          aria-hidden="true"
                        />
                        <span className="truncate">
                          {listing.location?.locality}, {listing.location?.city}
                        </span>
                      </p>

                      {listing.moderationNote ? (
                        <p className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                          <strong>Moderation note:</strong> {listing.moderationNote}
                        </p>
                      ) : null}

                      {/* Availability Control */}
                      <div className="mt-auto space-y-3 border-t border-slate-100 pt-4">
                        <div className="flex items-center justify-between gap-3">
                          <label
                            htmlFor={`avail-${listing.id}`}
                            className="text-xs font-semibold uppercase tracking-wide text-slate-600"
                          >
                            Availability
                          </label>
                          <select
                            id={`avail-${listing.id}`}
                            value={listing.availabilityStatus}
                            disabled={isBusy}
                            onChange={(e) =>
                              handleAvailabilityChange(listing, e.target.value)
                            }
                            className="min-h-9 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-900 focus:border-brand-600 focus:bg-white disabled:opacity-60"
                          >
                            {AVAILABILITY_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <Button
                            variant="outline"
                            size="sm"
                            to={`/owner/listings/${listing.id}/edit`}
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteTarget(listing)}
                            className="border border-rose-200 text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Delete</span>
                          </Button>
                        </div>

                        {listing.moderationStatus === 'active' ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            to={`/listings/${listing.id}`}
                            className="w-full"
                          >
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>View public page</span>
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  </article>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <OwnerEnquiriesSection />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this listing?"
        message={
          deleteTarget
            ? `Are you sure you want to permanently delete "${deleteTarget.title}"? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete listing"
        tone="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null)
        }}
      />
    </section>
  )
}
