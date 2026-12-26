import { useId, useState } from 'react'
import { AlertCircle } from 'lucide-react'
import { CATEGORY_OPTIONS } from '../../utils/format'
import {
  AVAILABILITY_OPTIONS,
  COMMON_FACILITIES,
  formatFacilityLabel,
  getListingPlaceholderImage,
  validateListingForm,
} from '../../utils/listingValidation'
import { Button } from '../common/Button'
import { ListingImagePicker } from './ListingImagePicker'

function buildInitialState(initialValues) {
  const existingFacilities = Array.isArray(initialValues?.facilities)
    ? initialValues.facilities.map((item) => String(item).toLowerCase())
    : []
  const commonSet = new Set(COMMON_FACILITIES)
  const selectedCommon = existingFacilities.filter((f) => commonSet.has(f))
  const customList = existingFacilities.filter((f) => !commonSet.has(f))

  return {
    title: initialValues?.title || '',
    category: initialValues?.category || 'room',
    availabilityStatus: initialValues?.availabilityStatus || 'available',
    rent: initialValues?.rent ?? '',
    deposit: initialValues?.deposit ?? '',
    city: initialValues?.location?.city || '',
    locality: initialValues?.location?.locality || '',
    address: initialValues?.location?.address || '',
    description: initialValues?.description || '',
    facilities: selectedCommon,
    customFacilities: customList.join(', '),
  }
}

export function ListingForm({
  initialValues = null,
  existingImages = [],
  removingPublicId = '',
  submitLabel = 'Publish listing',
  submitting = false,
  serverError = '',
  onRemoveExistingImage,
  onSubmit,
  onCancel,
}) {
  const [form, setForm] = useState(() => buildInitialState(initialValues))
  const [pendingFiles, setPendingFiles] = useState([])
  const [errors, setErrors] = useState({})

  const titleId = useId()
  const categoryId = useId()
  const statusId = useId()
  const rentId = useId()
  const depositId = useId()
  const cityId = useId()
  const localityId = useId()
  const addressId = useId()
  const descId = useId()
  const customFacId = useId()

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: '' }))
    }
  }

  const toggleFacility = (facility) => {
    setForm((prev) => {
      const exists = prev.facilities.includes(facility)
      return {
        ...prev,
        facilities: exists
          ? prev.facilities.filter((item) => item !== facility)
          : [...prev.facilities, facility],
      }
    })
    if (errors.facilities) {
      setErrors((prev) => ({ ...prev, facilities: '' }))
    }
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const { errors: nextErrors, payload } = validateListingForm(form)
    setErrors(nextErrors)
    if (!payload) return
    onSubmit(payload, pendingFiles)
  }

  const previewImage = getListingPlaceholderImage(form.category)

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {serverError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      ) : null}

      {/* Core Details */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6 space-y-5">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-lg font-bold text-slate-900">Property details</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Clear titles and accurate descriptions help genuine renters enquire faster.
          </p>
        </div>

        <div>
          <label htmlFor={titleId} className="mb-1.5 block text-sm font-semibold text-slate-800">
            Listing title <span className="text-rose-600">*</span>
          </label>
          <input
            id={titleId}
            type="text"
            required
            maxLength={120}
            value={form.title}
            onChange={(e) => setField('title', e.target.value)}
            aria-invalid={Boolean(errors.title)}
            placeholder="e.g. Sunlit Single Room near Metro Station"
            className="min-h-11 w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:bg-white"
          />
          {errors.title ? (
            <p className="mt-1.5 text-xs font-medium text-rose-700">{errors.title}</p>
          ) : null}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor={categoryId} className="mb-1.5 block text-sm font-semibold text-slate-800">
              Property category <span className="text-rose-600">*</span>
            </label>
            <select
              id={categoryId}
              value={form.category}
              onChange={(e) => setField('category', e.target.value)}
              aria-invalid={Boolean(errors.category)}
              className="min-h-11 w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-900 focus:border-brand-600 focus:bg-white"
            >
              {CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
            {errors.category ? (
              <p className="mt-1.5 text-xs font-medium text-rose-700">{errors.category}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor={statusId} className="mb-1.5 block text-sm font-semibold text-slate-800">
              Availability status <span className="text-rose-600">*</span>
            </label>
            <select
              id={statusId}
              value={form.availabilityStatus}
              onChange={(e) => setField('availabilityStatus', e.target.value)}
              aria-invalid={Boolean(errors.availabilityStatus)}
              className="min-h-11 w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-900 focus:border-brand-600 focus:bg-white"
            >
              {AVAILABILITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-slate-500">
              You control this manually — enquiries never auto-change availability.
            </p>
            {errors.availabilityStatus ? (
              <p className="mt-1 text-xs font-medium text-rose-700">
                {errors.availabilityStatus}
              </p>
            ) : null}
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor={rentId} className="mb-1.5 block text-sm font-semibold text-slate-800">
              Monthly rent (INR) <span className="text-rose-600">*</span>
            </label>
            <input
              id={rentId}
              type="number"
              min="0"
              step="100"
              inputMode="numeric"
              required
              value={form.rent}
              onChange={(e) => setField('rent', e.target.value)}
              aria-invalid={Boolean(errors.rent)}
              placeholder="e.g. 11000"
              className="min-h-11 w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3.5 py-2 text-sm tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:bg-white"
            />
            {errors.rent ? (
              <p className="mt-1.5 text-xs font-medium text-rose-700">{errors.rent}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor={depositId} className="mb-1.5 block text-sm font-semibold text-slate-800">
              Security deposit (INR) <span className="text-rose-600">*</span>
            </label>
            <input
              id={depositId}
              type="number"
              min="0"
              step="100"
              inputMode="numeric"
              required
              value={form.deposit}
              onChange={(e) => setField('deposit', e.target.value)}
              aria-invalid={Boolean(errors.deposit)}
              placeholder="e.g. 22000"
              className="min-h-11 w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3.5 py-2 text-sm tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:bg-white"
            />
            {errors.deposit ? (
              <p className="mt-1.5 text-xs font-medium text-rose-700">{errors.deposit}</p>
            ) : null}
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor={descId} className="text-sm font-semibold text-slate-800">
              Description <span className="text-rose-600">*</span>
            </label>
            <span className="text-xs tabular-nums text-slate-500">
              {form.description.length}/3000
            </span>
          </div>
          <textarea
            id={descId}
            rows={4}
            required
            maxLength={3000}
            value={form.description}
            onChange={(e) => setField('description', e.target.value)}
            aria-invalid={Boolean(errors.description)}
            placeholder="Describe room size, furnishing, house rules, nearby transit, electricity/water terms, etc. (minimum 20 characters)"
            className="w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:bg-white"
          />
          {errors.description ? (
            <p className="mt-1.5 text-xs font-medium text-rose-700">
              {errors.description}
            </p>
          ) : null}
        </div>
      </div>

      {/* Location */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6 space-y-5">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-lg font-bold text-slate-900">Location</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Provide accurate city and locality. Full street address is optional.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor={cityId} className="mb-1.5 block text-sm font-semibold text-slate-800">
              City <span className="text-rose-600">*</span>
            </label>
            <input
              id={cityId}
              type="text"
              required
              maxLength={60}
              value={form.city}
              onChange={(e) => setField('city', e.target.value)}
              aria-invalid={Boolean(errors.city)}
              placeholder="e.g. Bengaluru"
              className="min-h-11 w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:bg-white"
            />
            {errors.city ? (
              <p className="mt-1.5 text-xs font-medium text-rose-700">{errors.city}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor={localityId} className="mb-1.5 block text-sm font-semibold text-slate-800">
              Locality / Area <span className="text-rose-600">*</span>
            </label>
            <input
              id={localityId}
              type="text"
              required
              maxLength={100}
              value={form.locality}
              onChange={(e) => setField('locality', e.target.value)}
              aria-invalid={Boolean(errors.locality)}
              placeholder="e.g. Koramangala 4th Block"
              className="min-h-11 w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:bg-white"
            />
            {errors.locality ? (
              <p className="mt-1.5 text-xs font-medium text-rose-700">{errors.locality}</p>
            ) : null}
          </div>
        </div>

        <div>
          <label htmlFor={addressId} className="mb-1.5 block text-sm font-semibold text-slate-800">
            Landmark or street address (optional)
          </label>
          <input
            id={addressId}
            type="text"
            maxLength={250}
            value={form.address}
            onChange={(e) => setField('address', e.target.value)}
            aria-invalid={Boolean(errors.address)}
            placeholder="e.g. Near Sony World Signal, 2nd Cross"
            className="min-h-11 w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:bg-white"
          />
          {errors.address ? (
            <p className="mt-1.5 text-xs font-medium text-rose-700">{errors.address}</p>
          ) : null}
        </div>
      </div>

      {/* Facilities */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6 space-y-4">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-lg font-bold text-slate-900">Facilities</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Select everything included with the property (up to 20 total).
          </p>
        </div>

        <fieldset>
          <legend className="visually-hidden">Common facilities</legend>
          <div className="flex flex-wrap gap-2">
            {COMMON_FACILITIES.map((facility) => {
              const active = form.facilities.includes(facility)
              return (
                <button
                  key={facility}
                  type="button"
                  onClick={() => toggleFacility(facility)}
                  aria-pressed={active}
                  className={`min-h-9 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'border-brand-600 bg-brand-600 text-white'
                      : 'border-slate-300 bg-white text-slate-700 hover:border-brand-400 hover:bg-brand-50'
                  }`}
                >
                  {formatFacilityLabel(facility)}
                </button>
              )
            })}
          </div>
        </fieldset>

        <div>
          <label htmlFor={customFacId} className="mb-1.5 block text-sm font-semibold text-slate-800">
            Other facilities (optional, comma-separated)
          </label>
          <input
            id={customFacId}
            type="text"
            value={form.customFacilities}
            onChange={(e) => setField('customFacilities', e.target.value)}
            placeholder="e.g. Gym, Separate Entry, Terrace Access"
            className="min-h-11 w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:bg-white"
          />
          {errors.facilities ? (
            <p className="mt-1.5 text-xs font-medium text-rose-700">{errors.facilities}</p>
          ) : null}
        </div>
      </div>

      {/* Property Photos */}
      <ListingImagePicker
        existingImages={existingImages}
        pendingFiles={pendingFiles}
        placeholderImage={previewImage}
        removingPublicId={removingPublicId}
        disabled={submitting}
        onAddFiles={(files) => setPendingFiles((prev) => [...prev, ...files])}
        onRemovePending={(index) =>
          setPendingFiles((prev) => prev.filter((_, idx) => idx !== index))
        }
        onRemoveExisting={onRemoveExistingImage}
      />

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
        <Button variant="outline" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" size="lg" loading={submitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}
