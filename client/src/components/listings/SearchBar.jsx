import { useId, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MapPin, Search, SlidersHorizontal } from 'lucide-react'
import { CATEGORY_OPTIONS } from '../../utils/format'
import { Button } from '../common/Button'

export function SearchBar({
  initialQuery = '',
  initialCategory = '',
  variant = 'hero',
  onSearch,
}) {
  const navigate = useNavigate()
  const [query, setQuery] = useState(initialQuery)
  const [category, setCategory] = useState(initialCategory)

  const queryId = useId()
  const categoryId = useId()

  const handleSubmit = (event) => {
    event.preventDefault()
    const trimmed = query.trim()

    if (onSearch) {
      onSearch({ q: trimmed, category })
      return
    }

    const params = new URLSearchParams()
    if (trimmed) params.set('q', trimmed)
    if (category) params.set('category', category)
    const searchString = params.toString()
    navigate(searchString ? `/listings?${searchString}` : '/listings')
  }

  const isHero = variant === 'hero'

  return (
    <search aria-label="Search rental listings">
      <form
        action="/listings"
        method="GET"
        onSubmit={handleSubmit}
        className={
          isHero
            ? 'rounded-2xl border border-slate-200 bg-white p-3 shadow-search sm:p-4'
            : 'rounded-2xl border border-slate-200 bg-white p-3 shadow-card'
        }
      >
        <div
          className={
            isHero
              ? 'grid gap-3 md:grid-cols-[1.5fr_1fr_auto] md:items-end'
              : 'grid gap-3 md:grid-cols-[1.6fr_1fr_auto] md:items-end'
          }
        >
          {/* City or locality input */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={queryId}
              className="text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              City or locality
            </label>
            <div className="relative">
              <MapPin
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id={queryId}
                name="q"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="e.g. Koramangala, Pune, Noida"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="search"
                className="min-h-12 w-full rounded-xl border border-slate-300 bg-slate-50/70 py-2.5 pr-3.5 pl-10 text-base text-slate-900 placeholder:text-slate-500 transition-colors hover:border-slate-400 focus:border-brand-600 focus:bg-white sm:text-sm"
              />
            </div>
          </div>

          {/* Property category select */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={categoryId}
              className="text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Property type
            </label>
            <div className="relative">
              <SlidersHorizontal
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <select
                id={categoryId}
                name="category"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="min-h-12 w-full rounded-xl border border-slate-300 bg-slate-50/70 py-2.5 pr-9 pl-10 text-base text-slate-900 transition-colors hover:border-slate-400 focus:border-brand-600 focus:bg-white sm:text-sm"
              >
                <option value="">All categories</option>
                {CATEGORY_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Submit button */}
          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full md:w-auto min-h-12 whitespace-nowrap"
          >
            <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Search</span>
          </Button>
        </div>
      </form>
    </search>
  )
}
