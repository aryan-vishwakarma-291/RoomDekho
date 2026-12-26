import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { AlertCircle, ArrowLeft } from 'lucide-react'
import { LoadingScreen } from '../components/auth/LoadingScreen'
import { EmptyState } from '../components/common/EmptyState'
import { ListingForm } from '../components/owner/ListingForm'
import { useAuth } from '../context/AuthContext'
import {
  fetchMyListings,
  removeListingImage,
  updateListing,
  uploadListingImages,
} from '../services/api'

export function EditListingPage() {
  const { id } = useParams()
  const { getIdToken } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const [listing, setListing] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [removingPublicId, setRemovingPublicId] = useState('')
  const [serverError, setServerError] = useState(
    location.state?.flashError || '',
  )

  useEffect(() => {
    if (location.state?.flashError) {
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.pathname, location.state, navigate])

  useEffect(() => {
    let cancelled = false

    async function fetchInitial() {
      try {
        const token = await getIdToken()
        const items = await fetchMyListings(token)
        if (!cancelled) {
          setListing(items.find((item) => item.id === id) || null)
          setLoadError('')
        }
      } catch (error) {
        if (!cancelled) {
          setLoadError(error.message || 'Could not load listing details.')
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
  }, [getIdToken, id])

  const handleRemoveExistingImage = async (publicId) => {
    setServerError('')
    setRemovingPublicId(publicId)
    try {
      const token = await getIdToken()
      const updated = await removeListingImage(token, id, publicId)
      setListing(updated)
    } catch (error) {
      setServerError(error.message || 'Could not remove photo. Please try again.')
    } finally {
      setRemovingPublicId('')
    }
  }

  const handleSubmit = async (payload, pendingFiles = []) => {
    setSubmitting(true)
    setServerError('')
    try {
      const token = await getIdToken()
      const updated = await updateListing(token, id, payload)

      if (pendingFiles.length > 0) {
        const uploadRes = await uploadListingImages(token, id, pendingFiles)
        setListing(uploadRes.listing)
      } else {
        setListing(updated)
      }

      navigate('/owner/dashboard', {
        replace: true,
        state: {
          flashMessage:
            pendingFiles.length > 0
              ? `"${updated.title}" updated with ${pendingFiles.length} new ${pendingFiles.length === 1 ? 'photo' : 'photos'}.`
              : `"${updated.title}" has been updated.`,
        },
      })
    } catch (error) {
      setServerError(error.message || 'Could not update listing. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <LoadingScreen message="Loading listing details..." />
  }

  if (loadError) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{loadError}</span>
        </div>
        <div className="mt-5">
          <Link
            to="/owner/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Owner Dashboard
          </Link>
        </div>
      </section>
    )
  }

  if (!listing) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <EmptyState
          title="Listing not found"
          description="This listing does not exist or does not belong to your owner account."
          actionLabel="Back to Owner Dashboard"
          actionTo="/owner/dashboard"
        />
      </section>
    )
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
        Edit listing
      </h1>
      <p className="mt-1.5 text-sm text-slate-600">
        Update rent, deposit, location, facilities, photos, description, or
        availability status for your property.
      </p>

      <div className="mt-7">
        <ListingForm
          key={listing.id}
          initialValues={listing}
          existingImages={listing.images || []}
          removingPublicId={removingPublicId}
          submitLabel="Save changes"
          submitting={submitting}
          serverError={serverError}
          onRemoveExistingImage={handleRemoveExistingImage}
          onSubmit={handleSubmit}
          onCancel={() => navigate('/owner/dashboard')}
        />
      </div>
    </section>
  )
}
