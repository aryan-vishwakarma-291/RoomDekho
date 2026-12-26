import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { ListingForm } from '../components/owner/ListingForm'
import { useAuth } from '../context/AuthContext'
import { createListing, uploadListingImages } from '../services/api'

export function CreateListingPage() {
  const { getIdToken } = useAuth()
  const navigate = useNavigate()
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState('')

  const handleSubmit = async (payload, pendingFiles = []) => {
    setSubmitting(true)
    setServerError('')

    let created = null
    try {
      const token = await getIdToken()
      created = await createListing(token, payload)

      if (pendingFiles.length > 0) {
        try {
          await uploadListingImages(token, created.id, pendingFiles)
        } catch (uploadError) {
          // Redirect to Edit so the owner can retry uploading without duplicating the listing.
          navigate(`/owner/listings/${created.id}/edit`, {
            replace: true,
            state: {
              flashError: `Listing "${created.title}" was saved, but image upload failed: ${uploadError.message}`,
            },
          })
          return
        }
      }

      navigate('/owner/dashboard', {
        replace: true,
        state: {
          flashMessage:
            pendingFiles.length > 0
              ? `"${created.title}" created with ${pendingFiles.length} uploaded ${pendingFiles.length === 1 ? 'photo' : 'photos'}.`
              : `"${created.title}" has been created.`,
        },
      })
    } catch (error) {
      setServerError(error.message || 'Could not create listing. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <Link
        to="/owner/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to Owner Dashboard</span>
      </Link>

      <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
        Create a new listing
      </h1>
      <p className="mt-1.5 text-sm text-slate-600">
        Publish a room, PG, flat, or apartment directly with up to 8 photos.
        Enquiries never change your availability automatically.
      </p>

      <div className="mt-7">
        <ListingForm
          submitLabel="Publish listing"
          submitting={submitting}
          serverError={serverError}
          onSubmit={handleSubmit}
          onCancel={() => navigate('/owner/dashboard')}
        />
      </div>
    </section>
  )
}
