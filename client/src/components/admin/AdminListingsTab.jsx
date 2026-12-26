import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import {
  deleteAdminListing,
  fetchAdminListings,
  updateAdminListingModeration,
} from '../../services/api'
import { AVAILABILITY_META, CATEGORY_META, formatINR } from '../../utils/format'
import { getListingPlaceholderImage } from '../../utils/listingValidation'
import { Badge } from '../common/Badge'
import { Button } from '../common/Button'
import { ConfirmDialog } from '../common/ConfirmDialog'
import { EmptyState } from '../common/EmptyState'

const PAGE_LIMIT = 10

const MODERATION_META = {
  active: { label: 'Active', tone: 'available' },
  hidden: { label: 'Hidden', tone: 'paused' },
  removed: { label: 'Removed', tone: 'occupied' },
}

function AdminListingRow({ listing, onUpdated, onRequestDelete }) {
  const { getIdToken } = useAuth()
  const [moderationStatus, setModerationStatus] = useState(listing.moderationStatus)
  const [moderationNote, setModerationNote] = useState(listing.moderationNote || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [savedNotice, setSavedNotice] = useState(false)

  const modMeta = MODERATION_META[listing.moderationStatus] || MODERATION_META.active
  const availMeta =
    AVAILABILITY_META[listing.availabilityStatus] || AVAILABILITY_META.available
  const catMeta = CATEGORY_META[listing.category] || CATEGORY_META.room
  const imageUrl =
    listing.images?.[0]?.url || getListingPlaceholderImage(listing.category)

  const hasChanges =
    moderationStatus !== listing.moderationStatus ||
    moderationNote.trim() !== (listing.moderationNote || '').trim()

  const handleSave = async (event) => {
    event.preventDefault()
    setError('')
    setSavedNotice(false)
    if (moderationNote.trim().length > 500) {
      setError('Moderation note must be at most 500 characters.')
      return
    }

    setSaving(true)
    try {
      const token = await getIdToken()
      if (!token) throw new Error('Please log in again.')
      const updated = await updateAdminListingModeration(token, listing.id, {
        moderationStatus,
        moderationNote: moderationNote.trim(),
      })
      setModerationStatus(updated.moderationStatus)
      setModerationNote(updated.moderationNote || '')
      setSavedNotice(true)
      onUpdated(updated)
    } catch (err) {
      setError(err?.message || 'Could not update moderation status.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:p-5">
      <div className="flex flex-col gap-4 md:flex-row">
        <img
          src={imageUrl}
          alt={listing.title}
          className="h-32 w-full rounded-xl bg-slate-100 object-cover md:h-28 md:w-44 shrink-0"
        />

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={modMeta.tone} showStatusIcon>
              Moderation: {modMeta.label}
            </Badge>
            <Badge tone={availMeta.tone}>{availMeta.label}</Badge>
            <Badge tone="neutral">{catMeta.shortLabel}</Badge>
          </div>

          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900">
              {listing.moderationStatus === 'active' ? (
                <Link
                  to={`/listings/${listing.id}`}
                  className="inline-flex items-center gap-1.5 hover:text-brand-700"
                >
                  <span>{listing.title}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </Link>
              ) : (
                listing.title
              )}
            </h3>
            <span className="text-sm font-bold tabular-nums text-slate-900">
              {formatINR(listing.rent)}/mo
            </span>
          </div>

          <p className="text-xs text-slate-600">
            {listing.location?.locality}, {listing.location?.city}
            {listing.owner?.fullName ? ` · Owner: ${listing.owner.fullName}` : ''}
          </p>

          {listing.moderationNote ? (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-900">
              <strong>Current note:</strong> {listing.moderationNote}
            </p>
          ) : null}
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="mt-4 space-y-3 border-t border-slate-100 pt-4"
      >
        <div className="grid gap-3 sm:grid-cols-[12rem_1fr]">
          <div>
            <label
              htmlFor={`mod-status-${listing.id}`}
              className="text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Moderation Status
            </label>
            <select
              id={`mod-status-${listing.id}`}
              value={moderationStatus}
              onChange={(e) => {
                setModerationStatus(e.target.value)
                setSavedNotice(false)
              }}
              className="mt-1 min-h-10 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-900 focus:border-brand-600 focus:bg-white"
            >
              <option value="active">Active (Public)</option>
              <option value="hidden">Hidden</option>
              <option value="removed">Removed</option>
            </select>
          </div>
          <div>
            <label
              htmlFor={`mod-note-${listing.id}`}
              className="text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Moderation Note{' '}
              <span className="font-normal normal-case text-slate-500">
                (visible to owner)
              </span>
            </label>
            <input
              id={`mod-note-${listing.id}`}
              type="text"
              maxLength={500}
              value={moderationNote}
              onChange={(e) => {
                setModerationNote(e.target.value)
                setSavedNotice(false)
              }}
              placeholder="e.g. Verified photos missing or misleading rent."
              className="mt-1 min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-h-5">
            {error ? (
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700">
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                {error}
              </p>
            ) : savedNotice ? (
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Moderation updated.
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onRequestDelete(listing)}
              className="border border-rose-200 text-rose-700 hover:bg-rose-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Delete permanently</span>
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={saving || !hasChanges}
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : null}
              <span>{saving ? 'Saving...' : 'Save moderation'}</span>
            </Button>
          </div>
        </div>
      </form>
    </li>
  )
}

export function AdminListingsTab({ onStatsChange }) {
  const { getIdToken } = useAuth()
  const [items, setItems] = useState([])
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  })
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const [moderationStatus, setModerationStatus] = useState('')
  const [category, setCategory] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')
  const [reloadTick, setReloadTick] = useState(0)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let cancelled = false
    const timer = setTimeout(async () => {
      try {
        const token = await getIdToken()
        if (!token || cancelled) return
        const result = await fetchAdminListings(token, {
          page,
          limit: PAGE_LIMIT,
          q,
          moderationStatus,
          category,
        })
        if (!cancelled) {
          setItems(result.items)
          setPagination(result.pagination)
          setError('')
        }
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || 'Could not load listings.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }, 200)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [getIdToken, page, q, moderationStatus, category, reloadTick])

  const handleUpdated = (updated) => {
    setItems((prev) =>
      prev.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)),
    )
    if (moderationStatus && updated.moderationStatus !== moderationStatus) {
      setReloadTick((t) => t + 1)
    }
    if (onStatsChange) onStatsChange()
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setError('')
    setFeedback('')
    setDeleting(true)
    try {
      const token = await getIdToken()
      if (!token) throw new Error('Please log in again.')
      const result = await deleteAdminListing(token, deleteTarget.id)
      const cleaned = result?.imageCleanup?.deleted || 0
      setItems((prev) => prev.filter((item) => item.id !== deleteTarget.id))
      setFeedback(
        `Deleted "${deleteTarget.title}" permanently${cleaned > 0 ? ` (${cleaned} Cloudinary image${cleaned === 1 ? '' : 's'} cleaned up)` : ''}.`,
      )
      setDeleteTarget(null)
      setReloadTick((t) => t + 1)
      if (onStatsChange) onStatsChange()
    } catch (err) {
      setError(err?.message || 'Could not delete listing.')
      setDeleteTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:grid-cols-[1fr_11rem_10rem_auto]">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <label htmlFor="admin-listings-search" className="sr-only">
            Search listings
          </label>
          <input
            id="admin-listings-search"
            type="search"
            value={q}
            onChange={(e) => {
              setLoading(true)
              setQ(e.target.value)
              setPage(1)
            }}
            placeholder="Search title, city, or locality..."
            className="min-h-10 w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600"
          />
        </div>

        <label className="sr-only" htmlFor="admin-listings-mod">
          Filter by moderation status
        </label>
        <select
          id="admin-listings-mod"
          value={moderationStatus}
          onChange={(e) => {
            setLoading(true)
            setModerationStatus(e.target.value)
            setPage(1)
          }}
          className="min-h-10 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:bg-white"
        >
          <option value="">All moderation</option>
          <option value="active">Active</option>
          <option value="hidden">Hidden</option>
          <option value="removed">Removed</option>
        </select>

        <label className="sr-only" htmlFor="admin-listings-cat">
          Filter by category
        </label>
        <select
          id="admin-listings-cat"
          value={category}
          onChange={(e) => {
            setLoading(true)
            setCategory(e.target.value)
            setPage(1)
          }}
          className="min-h-10 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:bg-white"
        >
          <option value="">All categories</option>
          <option value="room">Room</option>
          <option value="pg">PG</option>
          <option value="flat">Flat</option>
          <option value="apartment">Apartment</option>
        </select>

        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setLoading(true)
            setReloadTick((t) => t + 1)
          }}
          className="min-h-10"
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>Refresh</span>
        </Button>
      </div>

      {feedback ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {error}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setLoading(true)
              setReloadTick((t) => t + 1)
            }}
          >
            Retry
          </Button>
        </div>
      ) : null}

      {loading ? (
        <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>Loading listings...</span>
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No listings match these filters"
          description="Try clearing the search query or selecting a different moderation status or category."
        />
      ) : (
        <>
          <ul className="space-y-4">
            {items.map((listing) => (
              <AdminListingRow
                key={listing.id}
                listing={listing}
                onUpdated={handleUpdated}
                onRequestDelete={setDeleteTarget}
              />
            ))}
          </ul>

          {pagination.totalPages > 1 ? (
            <nav
              aria-label="Listings pagination"
              className="flex flex-wrap items-center justify-center gap-2"
            >
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setLoading(true)
                  setPage((p) => Math.max(1, p - 1))
                }}
                disabled={page <= 1}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </Button>
              <span className="px-3 text-sm font-medium tabular-nums text-slate-700">
                Page {pagination.page} of {pagination.totalPages} ({pagination.total})
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setLoading(true)
                  setPage((p) => Math.min(pagination.totalPages, p + 1))
                }}
                disabled={page >= pagination.totalPages}
              >
                Next
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </nav>
          ) : null}
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Permanently delete listing?"
        message={
          deleteTarget
            ? `This will permanently delete "${deleteTarget.title}" from MongoDB and remove its uploaded Cloudinary images. This cannot be undone.`
            : ''
        }
        confirmLabel="Delete permanently"
        tone="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null)
        }}
      />
    </div>
  )
}
