import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { Badge } from '../components/common/Badge'
import { Button } from '../components/common/Button'
import { EmptyState } from '../components/common/EmptyState'
import { SkeletonCard } from '../components/common/SkeletonCard'
import { ListingCard } from '../components/listings/ListingCard'
import { SearchBar } from '../components/listings/SearchBar'
import { fetchListings } from '../services/api'
import {
  AVAILABILITY_META,
  CATEGORY_META,
  CATEGORY_OPTIONS,
  SORT_OPTIONS,
} from '../utils/format'
import {
  COMMON_FACILITIES,
  formatFacilityLabel,
} from '../utils/listingValidation'

const PAGE_LIMIT = 9

function FilterControls({
  city,
  locality,
  category,
  availability,
  minRent,
  maxRent,
  selectedFacilities,
  rentRangeError,
  onChange,
  onToggleFacility,
  onReset,
  hasActiveFilters,
  idPrefix,
}) {
  return (
    <div className="space-y-6">
      {/* Category */}
      <fieldset>
        <legend className="text-xs font-semibold uppercase tracking-wide text-slate-600">
          Property Category
        </legend>
        <div className="mt-2.5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onChange('category', '')}
            aria-pressed={category === ''}
            className={`min-h-9 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
              category === ''
                ? 'border-brand-600 bg-brand-600 text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:border-brand-400 hover:bg-brand-50'
            }`}
          >
            All
          </button>
          {CATEGORY_OPTIONS.map((option) => {
            const active = category === option.id
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => onChange('category', option.id)}
                aria-pressed={active}
                className={`min-h-9 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-brand-400 hover:bg-brand-50'
                }`}
              >
                {option.shortLabel}
              </button>
            )
          })}
        </div>
      </fieldset>

      {/* City & Locality */}
      <div className="space-y-3">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={`${idPrefix}-city`}
            className="text-xs font-semibold uppercase tracking-wide text-slate-600"
          >
            City
          </label>
          <input
            id={`${idPrefix}-city`}
            type="text"
            value={city}
            onChange={(event) => onChange('city', event.target.value)}
            placeholder="e.g. Bengaluru"
            className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={`${idPrefix}-locality`}
            className="text-xs font-semibold uppercase tracking-wide text-slate-600"
          >
            Locality
          </label>
          <input
            id={`${idPrefix}-locality`}
            type="text"
            value={locality}
            onChange={(event) => onChange('locality', event.target.value)}
            placeholder="e.g. Koramangala"
            className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600"
          />
        </div>
      </div>

      {/* Rent Range */}
      <fieldset className="space-y-2.5">
        <legend className="text-xs font-semibold uppercase tracking-wide text-slate-600">
          Monthly Rent Range (₹)
        </legend>
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label htmlFor={`${idPrefix}-minRent`} className="visually-hidden">
              Minimum rent
            </label>
            <input
              id={`${idPrefix}-minRent`}
              type="number"
              min="0"
              step="500"
              inputMode="numeric"
              value={minRent}
              onChange={(event) => onChange('minRent', event.target.value)}
              placeholder="Min"
              className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-brand-600"
            />
          </div>
          <div>
            <label htmlFor={`${idPrefix}-maxRent`} className="visually-hidden">
              Maximum rent
            </label>
            <input
              id={`${idPrefix}-maxRent`}
              type="number"
              min="0"
              step="500"
              inputMode="numeric"
              value={maxRent}
              onChange={(event) => onChange('maxRent', event.target.value)}
              placeholder="Max"
              className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-brand-600"
            />
          </div>
        </div>
        {rentRangeError ? (
          <p className="text-xs font-medium text-rose-700">{rentRangeError}</p>
        ) : null}
      </fieldset>

      {/* Facilities */}
      <fieldset>
        <legend className="text-xs font-semibold uppercase tracking-wide text-slate-600">
          Facilities
        </legend>
        <div className="mt-2.5 max-h-48 space-y-1.5 overflow-y-auto pr-1">
          {COMMON_FACILITIES.slice(0, 10).map((facility) => {
            const inputId = `${idPrefix}-fac-${facility.replace(/\s+/g, '-')}`
            const checked = selectedFacilities.includes(facility)
            return (
              <label
                key={facility}
                htmlFor={inputId}
                className="flex min-h-8 cursor-pointer items-center gap-2.5 rounded-lg px-1 text-sm text-slate-700 hover:text-slate-900"
              >
                <input
                  id={inputId}
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleFacility(facility)}
                  className="h-4 w-4 accent-[#0f766e]"
                />
                <span>{formatFacilityLabel(facility)}</span>
              </label>
            )
          })}
        </div>
      </fieldset>

      {/* Availability */}
      <fieldset>
        <legend className="text-xs font-semibold uppercase tracking-wide text-slate-600">
          Availability Status
        </legend>
        <div className="mt-2.5 space-y-2">
          {[
            { value: '', label: 'All statuses' },
            { value: 'available', label: 'Available only' },
            { value: 'paused', label: 'Paused' },
            { value: 'occupied', label: 'Occupied' },
          ].map((option) => {
            const inputId = `${idPrefix}-status-${option.value || 'all'}`
            return (
              <label
                key={option.label}
                htmlFor={inputId}
                className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg px-1 text-sm text-slate-700 hover:text-slate-900"
              >
                <input
                  id={inputId}
                  type="radio"
                  name={`${idPrefix}-availability`}
                  value={option.value}
                  checked={availability === option.value}
                  onChange={() => onChange('availability', option.value)}
                  className="h-4 w-4 accent-[#0f766e]"
                />
                <span>{option.label}</span>
              </label>
            )
          })}
        </div>
      </fieldset>

      {hasActiveFilters ? (
        <Button
          variant="outline"
          size="sm"
          onClick={onReset}
          className="w-full"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Reset all filters
        </Button>
      ) : null}
    </div>
  )
}

export function ListingsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const [items, setItems] = useState([])
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryCount, setRetryCount] = useState(0)

  const filterDialogRef = useRef(null)
  const sortId = useId()
  const desktopPrefix = useId()
  const mobilePrefix = useId()

  const query = searchParams.get('q') || ''
  const city = searchParams.get('city') || ''
  const locality = searchParams.get('locality') || ''
  const category = searchParams.get('category') || ''
  const availability = searchParams.get('availability') || ''
  const minRent = searchParams.get('minRent') || ''
  const maxRent = searchParams.get('maxRent') || ''
  const facilitiesParam = searchParams.get('facilities') || ''
  const sort = searchParams.get('sort') || 'newest'
  const pageRaw = Number(searchParams.get('page') || 1)
  const page = Number.isInteger(pageRaw) && pageRaw >= 1 ? pageRaw : 1

  const selectedFacilities = useMemo(
    () =>
      facilitiesParam
        .split(',')
        .map((item) => item.trim().toLowerCase())
        .filter(Boolean),
    [facilitiesParam],
  )

  const rentRangeError =
    minRent !== '' &&
    maxRent !== '' &&
    Number.isFinite(Number(minRent)) &&
    Number.isFinite(Number(maxRent)) &&
    Number(minRent) > Number(maxRent)
      ? 'Minimum rent cannot exceed maximum rent.'
      : ''

  useEffect(() => {
    const dialog = filterDialogRef.current
    if (!dialog) return

    if (mobileFiltersOpen && !dialog.open) {
      dialog.showModal()
    } else if (!mobileFiltersOpen && dialog.open) {
      dialog.close()
    }
  }, [mobileFiltersOpen])

  useEffect(() => {
    if (rentRangeError) {
      return undefined
    }

    let cancelled = false

    async function load() {
      setLoading(true)
      setError('')
      try {
        const result = await fetchListings({
          q: query,
          city,
          locality,
          category,
          availability,
          minRent,
          maxRent,
          facilities: facilitiesParam,
          sort,
          page,
          limit: PAGE_LIMIT,
        })
        if (!cancelled) {
          setItems(result.items)
          setPagination(result.pagination)
        }
      } catch (err) {
        if (!cancelled) {
          setItems([])
          setPagination({ page: 1, limit: PAGE_LIMIT, total: 0, totalPages: 1 })
          setError(err?.message || 'Could not load listings right now. Please try again.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    const timer = setTimeout(load, 200)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [
    query,
    city,
    locality,
    category,
    availability,
    minRent,
    maxRent,
    facilitiesParam,
    sort,
    page,
    rentRangeError,
    retryCount,
  ])

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)

    // Reset pagination when any filter or sort changes.
    if (key !== 'page') {
      next.delete('page')
    }
    setSearchParams(next, { replace: true })
  }

  const toggleFacility = (facility) => {
    const nextList = selectedFacilities.includes(facility)
      ? selectedFacilities.filter((item) => item !== facility)
      : [...selectedFacilities, facility]
    updateParam('facilities', nextList.join(','))
  }

  const handleSearch = ({ q, category: nextCategory }) => {
    const next = new URLSearchParams(searchParams)
    if (q) next.set('q', q)
    else next.delete('q')

    if (nextCategory) next.set('category', nextCategory)
    else next.delete('category')

    next.delete('page')
    setSearchParams(next, { replace: true })
  }

  const handlePageChange = (nextPage) => {
    if (nextPage < 1 || nextPage > pagination.totalPages) return
    updateParam('page', nextPage === 1 ? '' : String(nextPage))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const resetFilters = () => {
    setSearchParams({}, { replace: true })
    setMobileFiltersOpen(false)
  }

  const hasActiveFilters = Boolean(
    query ||
      city ||
      locality ||
      category ||
      availability ||
      minRent ||
      maxRent ||
      selectedFacilities.length > 0,
  )

  const activeChipCount =
    [query, city, locality, category, availability, minRent, maxRent].filter(Boolean)
      .length + selectedFacilities.length

  const startIndex =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1
  const endIndex = Math.min(pagination.page * pagination.limit, pagination.total)

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Page Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
            Explore Rentals
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Browse rooms, PGs, flats &amp; apartments
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Explore published listings directly from property owners — no login
            required to browse.
          </p>
        </div>
      </div>

      {/* Inline Search Bar */}
      <div className="mt-6">
        <SearchBar
          key={`${query}|${category}`}
          variant="compact"
          initialQuery={query}
          initialCategory={category}
          onSearch={handleSearch}
        />
      </div>

      {/* Main Content Grid */}
      <div className="mt-8 grid gap-8 lg:grid-cols-[17rem_1fr] lg:items-start">
        {/* Desktop Filter Sidebar */}
        <aside
          aria-label="Filter listings"
          className="hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-card lg:sticky lg:top-24 lg:block"
        >
          <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900">Filters</h2>
            {activeChipCount > 0 ? (
              <Badge tone="brand">{activeChipCount} active</Badge>
            ) : null}
          </div>
          <FilterControls
            city={city}
            locality={locality}
            category={category}
            availability={availability}
            minRent={minRent}
            maxRent={maxRent}
            selectedFacilities={selectedFacilities}
            rentRangeError={rentRangeError}
            onChange={updateParam}
            onToggleFacility={toggleFacility}
            onReset={resetFilters}
            hasActiveFilters={hasActiveFilters}
            idPrefix={desktopPrefix}
          />
        </aside>

        {/* Results Column */}
        <section aria-label="Listing results">
          {/* Toolbar: result count, mobile filter trigger, sort */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
            <p className="text-sm font-medium text-slate-700" role="status" aria-live="polite">
              {loading ? (
                'Loading listings...'
              ) : error ? (
                'Unable to load listings'
              ) : pagination.total === 0 ? (
                '0 listings found'
              ) : (
                <>
                  Showing{' '}
                  <strong className="font-bold tabular-nums text-slate-900">
                    {startIndex}–{endIndex}
                  </strong>{' '}
                  of{' '}
                  <strong className="font-bold tabular-nums text-slate-900">
                    {pagination.total}
                  </strong>{' '}
                  {pagination.total === 1 ? 'listing' : 'listings'}
                </>
              )}
            </p>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setMobileFiltersOpen(true)}
                className="min-h-10 lg:hidden"
              >
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                <span>Filters{activeChipCount ? ` (${activeChipCount})` : ''}</span>
              </Button>

              <div className="flex items-center gap-2">
                <label
                  htmlFor={sortId}
                  className="text-xs font-semibold text-slate-600 whitespace-nowrap"
                >
                  Sort by
                </label>
                <select
                  id={sortId}
                  value={sort}
                  onChange={(event) => updateParam('sort', event.target.value)}
                  className="min-h-10 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-900 focus:border-brand-600 focus:bg-white"
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Active filter chips */}
          {hasActiveFilters ? (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {query ? (
                <button
                  type="button"
                  onClick={() => updateParam('q', '')}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-800 hover:bg-brand-100"
                >
                  <span>Search: &ldquo;{query}&rdquo;</span>
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
              {city ? (
                <button
                  type="button"
                  onClick={() => updateParam('city', '')}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-800 hover:bg-brand-100"
                >
                  <span>City: {city}</span>
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
              {locality ? (
                <button
                  type="button"
                  onClick={() => updateParam('locality', '')}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-800 hover:bg-brand-100"
                >
                  <span>Locality: {locality}</span>
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
              {category ? (
                <button
                  type="button"
                  onClick={() => updateParam('category', '')}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-800 hover:bg-brand-100"
                >
                  <span>{CATEGORY_META[category]?.label || category}</span>
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
              {minRent ? (
                <button
                  type="button"
                  onClick={() => updateParam('minRent', '')}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-800 hover:bg-brand-100"
                >
                  <span>Min ₹{Number(minRent).toLocaleString('en-IN')}</span>
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
              {maxRent ? (
                <button
                  type="button"
                  onClick={() => updateParam('maxRent', '')}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-800 hover:bg-brand-100"
                >
                  <span>Max ₹{Number(maxRent).toLocaleString('en-IN')}</span>
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
              {selectedFacilities.map((facility) => (
                <button
                  key={facility}
                  type="button"
                  onClick={() => toggleFacility(facility)}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-800 hover:bg-brand-100"
                >
                  <span>{formatFacilityLabel(facility)}</span>
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ))}
              {availability ? (
                <button
                  type="button"
                  onClick={() => updateParam('availability', '')}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-800 hover:bg-brand-100"
                >
                  <span>
                    Status: {AVAILABILITY_META[availability]?.label || availability}
                  </span>
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex min-h-8 items-center px-2 text-xs font-semibold text-slate-600 underline hover:text-slate-900"
              >
                Clear all
              </button>
            </div>
          ) : null}

          {/* Content: Loading / Error / Grid / Empty */}
          {rentRangeError ? (
            <div
              role="alert"
              className="mt-6 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
              <span>{rentRangeError}</span>
            </div>
          ) : loading ? (
            <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }, (_, idx) => (
                <SkeletonCard key={idx} />
              ))}
            </div>
          ) : error ? (
            <div
              role="alert"
              className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-900"
            >
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
                <div>
                  <h2 className="text-base font-bold">Could not load listings</h2>
                  <p className="mt-1 text-sm text-rose-800">{error}</p>
                </div>
              </div>
              <div className="mt-4">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setRetryCount((prev) => prev + 1)}
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Try again
                </Button>
              </div>
            </div>
          ) : items.length > 0 ? (
            <>
              <ul className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((listing) => (
                  <li key={listing.id} className="h-full">
                    <ListingCard listing={listing} linkToDetails />
                  </li>
                ))}
              </ul>

              {/* Pagination */}
              {pagination.totalPages > 1 ? (
                <nav
                  aria-label="Listings pagination"
                  className="mt-10 flex flex-wrap items-center justify-center gap-2"
                >
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={pagination.page <= 1}
                    onClick={() => handlePageChange(pagination.page - 1)}
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Previous</span>
                  </Button>

                  <span className="px-3 text-sm font-medium tabular-nums text-slate-700 sm:hidden">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>

                  <div className="hidden items-center gap-1.5 sm:flex">
                    {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map(
                      (pageNum) => {
                        const isCurrent = pageNum === pagination.page
                        return (
                          <button
                            key={pageNum}
                            type="button"
                            onClick={() => handlePageChange(pageNum)}
                            aria-current={isCurrent ? 'page' : undefined}
                            className={`flex h-9 min-w-9 items-center justify-center rounded-lg border px-2.5 text-sm font-semibold tabular-nums transition-colors ${
                              isCurrent
                                ? 'border-brand-600 bg-brand-600 text-white'
                                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {pageNum}
                          </button>
                        )
                      },
                    )}
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => handlePageChange(pagination.page + 1)}
                  >
                    <span>Next</span>
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </nav>
              ) : null}
            </>
          ) : (
            <div className="mt-6">
              <EmptyState
                title={
                  hasActiveFilters
                    ? 'No listings match those filters'
                    : 'No published listings yet'
                }
                description={
                  hasActiveFilters
                    ? 'Try widening your rent range, removing a facility filter, or searching a different city or locality.'
                    : 'Published properties from owners will appear here automatically once added.'
                }
                actionLabel={hasActiveFilters ? 'Reset all filters' : undefined}
                onAction={hasActiveFilters ? resetFilters : undefined}
              />
            </div>
          )}
        </section>
      </div>

      {/* Mobile Filters Drawer (native modal dialog) */}
      <dialog
        ref={filterDialogRef}
        aria-label="Filter listings"
        onClose={() => setMobileFiltersOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            setMobileFiltersOpen(false)
          }
        }}
        className="rd-drawer fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none max-w-none w-[min(88dvw,22rem)] border-l border-slate-200 bg-white p-0 text-slate-900 shadow-2xl"
      >
        <div className="flex h-full flex-col">
          <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
            <h2 className="text-base font-bold text-slate-900">Filters</h2>
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              aria-label="Close filters"
              autoFocus
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-5">
            <FilterControls
              city={city}
              locality={locality}
              category={category}
              availability={availability}
              minRent={minRent}
              maxRent={maxRent}
              selectedFacilities={selectedFacilities}
              rentRangeError={rentRangeError}
              onChange={updateParam}
              onToggleFacility={toggleFacility}
              onReset={resetFilters}
              hasActiveFilters={hasActiveFilters}
              idPrefix={mobilePrefix}
            />
          </div>
          <div className="border-t border-slate-200 bg-slate-50 p-4">
            <Button
              variant="primary"
              className="w-full"
              onClick={() => setMobileFiltersOpen(false)}
            >
              {loading
                ? 'Loading listings...'
                : `Show ${pagination.total} ${pagination.total === 1 ? 'listing' : 'listings'}`}
            </Button>
          </div>
        </div>
      </dialog>
    </div>
  )
}
