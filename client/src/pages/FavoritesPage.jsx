import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Heart,
  RefreshCw,
  Trash2,
} from 'lucide-react'
import { Button } from '../components/common/Button'
import { EmptyState } from '../components/common/EmptyState'
import { SkeletonCard } from '../components/common/SkeletonCard'
import { ListingCard } from '../components/listings/ListingCard'
import { useAuth } from '../context/AuthContext'
import { useFavorites } from '../context/FavoritesContext'
import { fetchFavorites, removeFavorite } from '../services/api'
import { formatUnavailableReason } from '../utils/favoriteValidation'

const PAGE_LIMIT = 9

function UnavailableFavoriteCard({ favorite, removing, onRemove }) {
  const { title, description } = formatUnavailableReason(favorite.unavailableReason)

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-amber-200 bg-amber-50/70 p-5 shadow-card">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-bold text-slate-900">{title}</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-700">
            {description}
          </p>
        </div>
      </div>

      <div className="mt-auto pt-5">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onRemove(favorite.listingId)}
          disabled={removing || !favorite.listingId}
          className="w-full border-amber-300 bg-white text-slate-800 hover:bg-amber-100"
        >
          <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{removing ? 'Removing...' : 'Remove from favourites'}</span>
        </Button>
      </div>
    </article>
  )
}

export function FavoritesPage() {
  const { getIdToken } = useAuth()
  const { notifyFavoriteRemoved } = useFavorites()

  const [items, setItems] = useState([])
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [removingId, setRemovingId] = useState('')
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function loadFavorites() {
      try {
        const token = await getIdToken()
        if (!token) {
          throw new Error('Please log in again to view your saved listings.')
        }
        const result = await fetchFavorites(token, {
          page,
          limit: PAGE_LIMIT,
        })
        if (!cancelled) {
          setItems(result.items)
          setPagination(result.pagination)
          setError('')
        }
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || 'Could not load your saved listings.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadFavorites()
    return () => {
      cancelled = true
    }
  }, [getIdToken, page, reloadCount])

  const handleRetry = () => {
    setLoading(true)
    setError('')
    setReloadCount((prev) => prev + 1)
  }

  const handlePageChange = (nextPage) => {
    if (nextPage === page || nextPage < 1 || nextPage > pagination.totalPages) {
      return
    }
    setLoading(true)
    setPage(nextPage)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleLocalRemoved = useCallback(
    (listingId) => {
      setItems((prev) => {
        const remaining = prev.filter(
          (fav) => String(fav.listingId) !== String(listingId),
        )
        if (remaining.length === 0 && page > 1) {
          setLoading(true)
          setPage((p) => Math.max(1, p - 1))
        }
        return remaining
      })
      setPagination((prev) => {
        const nextTotal = Math.max(0, prev.total - 1)
        return {
          ...prev,
          total: nextTotal,
          totalPages: Math.max(1, Math.ceil(nextTotal / prev.limit)),
        }
      })
    },
    [page],
  )

  const handleRemoveUnavailable = async (listingId) => {
    if (!listingId) return
    setActionError('')
    setRemovingId(listingId)
    try {
      const token = await getIdToken()
      if (!token) {
        throw new Error('Please log in again to update your favourites.')
      }
      await removeFavorite(token, listingId)
      notifyFavoriteRemoved(listingId)
      handleLocalRemoved(listingId)
    } catch (err) {
      if (err?.status === 404) {
        notifyFavoriteRemoved(listingId)
        handleLocalRemoved(listingId)
      } else {
        setActionError(
          err?.message || 'Could not remove this listing from your favourites.',
        )
      }
    } finally {
      setRemovingId('')
    }
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-brand-700">
            <Heart className="h-3.5 w-3.5 fill-rose-500 text-rose-500" aria-hidden="true" />
            Saved Listings
          </p>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            My Favourites
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Rooms, PGs, flats, and apartments you saved to compare later.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {!loading && !error ? (
            <span className="rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold tabular-nums text-slate-700">
              {pagination.total} saved
            </span>
          ) : null}
          <Button variant="outline" size="sm" to="/listings">
            Browse listings
          </Button>
        </div>
      </div>

      {/* Inline Action Error */}
      {actionError ? (
        <div
          role="alert"
          className="mt-6 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      ) : null}

      {/* Content */}
      <div className="mt-7">
        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <SkeletonCard key={index} />
            ))}
          </div>
        ) : error ? (
          <div
            role="alert"
            className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-900"
          >
            <div className="flex items-start gap-3">
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-rose-600"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-base font-bold">Could not load favourites</h2>
                <p className="mt-1 text-sm text-rose-800">{error}</p>
              </div>
            </div>
            <div className="mt-4">
              <Button variant="primary" size="sm" onClick={handleRetry}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Try again
              </Button>
            </div>
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="No saved listings yet"
            description="Tap the heart icon on any listing in Browse Rooms or on a listing detail page to save it here."
            actionLabel="Browse rooms"
            actionTo="/listings"
          />
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((fav) =>
                fav.isAvailable && fav.listing ? (
                  <ListingCard
                    key={fav.id}
                    listing={fav.listing}
                    linkToDetails
                    onFavoriteToggled={(saved) => {
                      if (!saved) {
                        handleLocalRemoved(fav.listing.id)
                      }
                    }}
                  />
                ) : (
                  <UnavailableFavoriteCard
                    key={fav.id}
                    favorite={fav}
                    removing={removingId === fav.listingId}
                    onRemove={handleRemoveUnavailable}
                  />
                ),
              )}
            </div>

            {pagination.totalPages > 1 ? (
              <nav
                aria-label="Favourites pagination"
                className="mt-10 flex flex-wrap items-center justify-center gap-2"
              >
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page <= 1}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Previous
                </Button>
                <span className="px-3 text-sm font-medium tabular-nums text-slate-700">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page >= pagination.totalPages}
                >
                  Next
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </nav>
            ) : null}
          </>
        )}
      </div>
    </section>
  )
}
