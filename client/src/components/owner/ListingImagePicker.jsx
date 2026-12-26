import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { AlertCircle, ImagePlus, Loader2, Trash2, X } from 'lucide-react'
import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGES_PER_LISTING,
  validateSelectedImages,
} from '../../utils/listingValidation'

export function ListingImagePicker({
  existingImages = [],
  pendingFiles = [],
  placeholderImage,
  removingPublicId = '',
  disabled = false,
  onAddFiles,
  onRemovePending,
  onRemoveExisting,
}) {
  const inputRef = useRef(null)
  const inputId = useId()
  const [validationError, setValidationError] = useState('')

  // Generate object URLs for newly selected local images and revoke on cleanup.
  const previews = useMemo(
    () =>
      pendingFiles.map((file, index) => ({
        key: `${file.name}-${file.size}-${file.lastModified}-${index}`,
        name: file.name,
        url: URL.createObjectURL(file),
      })),
    [pendingFiles],
  )

  useEffect(() => {
    return () => {
      for (const entry of previews) {
        URL.revokeObjectURL(entry.url)
      }
    }
  }, [previews])

  const totalCount = existingImages.length + pendingFiles.length
  const remaining = MAX_IMAGES_PER_LISTING - totalCount

  const handleFileChange = (event) => {
    const { validFiles, error } = validateSelectedImages(
      event.target.files,
      totalCount,
    )
    setValidationError(error)
    if (validFiles.length > 0) {
      onAddFiles(validFiles)
    }
    // Reset input so re-selecting the same file after removing works cleanly.
    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Property photos</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            JPEG, PNG, or WebP · Max 5 MB each · Up to {MAX_IMAGES_PER_LISTING} photos.
          </p>
        </div>
        <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold tabular-nums text-slate-700">
          {totalCount} / {MAX_IMAGES_PER_LISTING}
        </span>
      </div>

      {validationError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <span>{validationError}</span>
        </div>
      ) : null}

      {/* Upload control */}
      <div>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          multiple
          accept={ALLOWED_IMAGE_TYPES.join(',')}
          disabled={disabled || remaining <= 0}
          onChange={handleFileChange}
          className="visually-hidden"
        />
        <label
          htmlFor={inputId}
          className={`flex min-h-24 w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-5 text-center transition-colors ${
            disabled || remaining <= 0
              ? 'cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400'
              : 'cursor-pointer border-brand-300 bg-brand-50/40 text-brand-900 hover:border-brand-500 hover:bg-brand-50'
          }`}
        >
          <ImagePlus className="h-6 w-6 text-brand-700" aria-hidden="true" />
          <span className="text-sm font-semibold">
            {remaining <= 0
              ? `Maximum ${MAX_IMAGES_PER_LISTING} photos reached`
              : 'Select photos to upload'}
          </span>
          <span className="text-xs text-slate-600">
            {remaining > 0
              ? `You can add ${remaining} more ${remaining === 1 ? 'image' : 'images'}`
              : 'Remove an existing photo to add another'}
          </span>
        </label>
      </div>

      {/* Existing uploaded Cloudinary photos */}
      {existingImages.length > 0 ? (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Uploaded photos ({existingImages.length})
          </p>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {existingImages.map((image) => {
              const isRemoving = removingPublicId === image.publicId
              return (
                <li
                  key={image.publicId}
                  className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                >
                  <img
                    src={image.url}
                    alt="Uploaded listing photo"
                    className="h-full w-full object-cover"
                  />
                  {onRemoveExisting ? (
                    <button
                      type="button"
                      disabled={disabled || isRemoving}
                      onClick={() => onRemoveExisting(image.publicId)}
                      aria-label="Remove uploaded photo"
                      className="absolute top-1.5 right-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-slate-900/75 text-white transition-colors hover:bg-rose-600 disabled:opacity-60"
                    >
                      {isRemoving ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>
                  ) : null}
                  <span className="absolute right-1.5 bottom-1.5 left-1.5 truncate rounded-md bg-emerald-900/75 px-1.5 py-0.5 text-center text-[10px] font-semibold text-white">
                    Uploaded
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}

      {/* Newly selected pending local previews */}
      {previews.length > 0 ? (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Ready to upload ({previews.length})
          </p>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {previews.map((item, idx) => (
              <li
                key={item.key}
                className="relative aspect-[4/3] overflow-hidden rounded-xl border border-brand-200 bg-slate-100"
              >
                <img
                  src={item.url}
                  alt={`Preview of ${item.name}`}
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onRemovePending(idx)}
                  aria-label={`Remove selected photo ${item.name}`}
                  className="absolute top-1.5 right-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-slate-900/75 text-white transition-colors hover:bg-rose-600 disabled:opacity-60"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="absolute right-1.5 bottom-1.5 left-1.5 truncate rounded-md bg-brand-900/75 px-1.5 py-0.5 text-center text-[10px] font-semibold text-white">
                  Will upload on save
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Honest placeholder preview when zero images exist yet */}
      {totalCount === 0 && placeholderImage ? (
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-200">
            <img
              src={placeholderImage}
              alt="Default category placeholder"
              className="h-full w-full object-cover"
            />
          </div>
          <p className="text-xs leading-relaxed text-slate-600">
            No photos selected yet. If you save without adding photos, a default
            category placeholder image is shown until you upload photos.
          </p>
        </div>
      ) : null}
    </div>
  )
}
