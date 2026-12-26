import { Heart, Loader2 } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useFavorites } from '../../context/FavoritesContext'
import { usePreviewUI } from '../../context/PreviewUIContext'
import { getFavoriteActionState } from '../../utils/favoriteValidation'

export function FavoriteButton({
  listingId,
  listingTitle = 'this listing',
  variant = 'icon',
  onToggled,
  className = '',
}) {
  const navigate = useNavigate()
  const location = useLocation()
  const { isAuthenticated, profileLoading, userProfile } = useAuth()
  const { isFavorited, isPending, toggleFavorite } = useFavorites()
  const { openNotice } = usePreviewUI()

  const saved = isFavorited(listingId)
  const pending = isPending(listingId)

  const handleClick = async (event) => {
    event.preventDefault()
    event.stopPropagation()

    const actionState = getFavoriteActionState({
      isAuthenticated,
      isProfileLoading: profileLoading,
      role: userProfile?.role || '',
      listingId: String(listingId || ''),
    })

    if (actionState === 'sample_only') {
      openNotice({
        phase: 'Sample Preview',
        title: 'Live listings required',
        message:
          'This homepage preview uses sample data. Open Browse Rooms to save live listings to your favourites.',
      })
      return
    }

    if (actionState === 'login_required') {
      navigate('/login', {
        state: { from: `${location.pathname}${location.search}` },
      })
      return
    }

    if (actionState === 'loading') {
      return
    }

    if (actionState === 'renter_only') {
      openNotice({
        phase: 'Renter Account Required',
        title: 'Favourites are for renters',
        message:
          'Only renter accounts can save listings to favourites. Property owners can manage their listings from the Owner Dashboard.',
      })
      return
    }

    try {
      const result = await toggleFavorite(listingId)
      if (!result.skipped && onToggled) {
        onToggled(result.saved)
      }
    } catch (error) {
      openNotice({
        phase: 'Favourites Error',
        title: 'Could not update favourites',
        message:
          error?.message ||
          'Something went wrong while updating your saved listings. Please try again.',
      })
    }
  }

  if (variant === 'button') {
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        aria-pressed={saved}
        className={`inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-65 ${
          saved
            ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
            : 'border-slate-300 bg-white text-slate-800 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700'
        } ${className}`}
      >
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <Heart
            className={`h-4 w-4 ${saved ? 'fill-rose-600 text-rose-600' : ''}`}
            aria-hidden="true"
          />
        )}
        <span>
          {pending
            ? saved
              ? 'Removing...'
              : 'Saving...'
            : saved
              ? 'Saved in favourites'
              : 'Save to favourites'}
        </span>
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      aria-pressed={saved}
      aria-label={
        saved
          ? `Remove ${listingTitle} from favourites`
          : `Save ${listingTitle} to favourites`
      }
      className={`flex h-10 w-10 items-center justify-center rounded-full border border-white/60 bg-white/92 shadow-xs backdrop-blur-xs transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-70 ${
        saved ? 'text-rose-600' : 'text-slate-700 hover:text-rose-600'
      } ${className}`}
    >
      {pending ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        <Heart
          className={`h-4.5 w-4.5 ${saved ? 'fill-rose-600 text-rose-600' : ''}`}
          aria-hidden="true"
        />
      )}
    </button>
  )
}
