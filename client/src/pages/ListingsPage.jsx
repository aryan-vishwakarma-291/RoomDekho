import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Info, RotateCcw, SlidersHorizontal, X } from 'lucide-react'
import { Badge } from '../components/common/Badge'
import { Button } from '../components/common/Button'
import { EmptyState } from '../components/common/EmptyState'
import { ListingCard } from '../components/listings/ListingCard'
import { SearchBar } from '../components/listings/SearchBar'
import { SAMPLE_LISTINGS } from '../data/sampleListings'
import {
  AVAILABILITY_META,
  BUDGET_OPTIONS,
  CATEGORY_META,
  CATEGORY_OPTIONS,
  SORT_OPTIONS,
} from '../utils/format'

function FilterControls({
  category,
  availability,
  maxRent,
  onChange,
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

      {/* Budget */}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={`${idPrefix}-budget`}
          className="text-xs font-semibold uppercase tracking-wide text-slate-600"
        >
          Max Monthly Rent
        </label>
        <select
          id={`${idPrefix}-budget`}
          value={maxRent}
          onChange={(event) => onChange('maxRent', event.target.value)}
          className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-600"
        >
          {BUDGET_OPTIONS.map((option) => (
            <option key={option.label} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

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
  const filterDialogRef = useRef(null)
  const sortId = useId()
  const desktopPrefix = useId()
  const mobilePrefix = useId()

  const query = searchParams.get('q') || ''
  const category = searchParams.get('category') || ''
  const availability = searchParams.get('availability') || ''
  const maxRent = searchParams.get('maxRent') || ''
  const sort = searchParams.get('sort') || 'newest'

  useEffect(() => {
    const dialog = filterDialogRef.current
    if (!dialog) return

    if (mobileFiltersOpen && !dialog.open) {
      dialog.showModal()
    } else if (!mobileFiltersOpen && dialog.open) {
      dialog.close()
    }
  }, [mobileFiltersOpen])

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams)
    if (value) {
      next.set(key, value)
    } else {
      next.delete(key)
    }
    setSearchParams(next, { replace: true })
  }

  const handleSearch = ({ q, category: nextCategory }) => {
    const next = new URLSearchParams(searchParams)
    if (q) next.set('q', q)
    else next.delete('q')

    if (nextCategory) next.set('category', nextCategory)
    else next.delete('category')

    setSearchParams(next, { replace: true })
  }

  const resetFilters = () => {
    setSearchParams({}, { replace: true })
    setMobileFiltersOpen(false)
  }

  const hasActiveFilters = Boolean(query || category || availability || maxRent)

  const filteredListings = useMemo(() => {
    const q = query.trim().toLowerCase()
    const maxBudget = maxRent ? Number(maxRent) : null

    const matches = SAMPLE_LISTINGS.filter((item) => {
      if (category && item.category !== category) return false
      if (availability && item.availabilityStatus !== availability) return false
      if (maxBudget && item.monthlyRent > maxBudget) return false

      if (q) {
        const haystack = [
          item.title,
          item.city,
          item.locality,
          item.category,
          ...item.facilities,
        ]
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })

    const sorted = [...matches]
    if (sort === 'price_asc') {
      sorted.sort((a, b) => a.monthlyRent - b.monthlyRent)
    } else if (sort === 'price_desc') {
      sorted.sort((a, b) => b.monthlyRent - a.monthlyRent)
    } else {
      sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    }
    return sorted
  }, [query, category, availability, maxRent, sort])

  const activeChipCount = [query, category, availability, maxRent].filter(Boolean).length

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="amber">Sample Placeholder Data</Badge>
            <span className="text-xs font-medium text-slate-500">
              Live MongoDB search &amp; pagination arrive in Phase 4
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Browse rooms, PGs, flats &amp; apartments
          </h1>
        </div>
      </div>

      {/* Honest Preview Banner */}
      <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-brand-200 bg-brand-50/75 px-4 py-3 text-xs leading-relaxed text-brand-900 sm:text-sm">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
        <p>
          Showing client-side filtered <strong>sample listings</strong> for
          Phase 1 UI preview. Guests can browse freely without signing in.
        </p>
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
      <div className="mt-8 grid gap-8 lg:grid-cols-[16.5rem_1fr] lg:items-start">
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
            category={category}
            availability={availability}
            maxRent={maxRent}
            onChange={updateParam}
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
              <strong className="font-bold tabular-nums text-slate-900">
                {filteredListings.length}
              </strong>{' '}
              sample {filteredListings.length === 1 ? 'listing' : 'listings'} found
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
              {maxRent ? (
                <button
                  type="button"
                  onClick={() => updateParam('maxRent', '')}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-800 hover:bg-brand-100"
                >
                  <span>Up to ₹{Number(maxRent).toLocaleString('en-IN')}/mo</span>
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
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

          {/* Grid or Empty State */}
          {filteredListings.length > 0 ? (
            <ul className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {filteredListings.map((listing) => (
                <li key={listing.id} className="h-full">
                  <ListingCard listing={listing} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-6">
              <EmptyState
                title="No sample listings match those filters"
                description="Try removing a budget limit, switching the availability status, or searching another popular city like Bengaluru, Pune, Noida, or Hyderabad."
                actionLabel="Reset all filters"
                onAction={resetFilters}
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
              category={category}
              availability={availability}
              maxRent={maxRent}
              onChange={updateParam}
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
              Show {filteredListings.length}{' '}
              {filteredListings.length === 1 ? 'listing' : 'listings'}
            </Button>
          </div>
        </div>
      </dialog>
    </div>
  )
}
