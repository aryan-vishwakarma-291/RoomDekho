import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  addFavorite,
  fetchFavoriteIds,
  removeFavorite,
} from '../services/api'
import { isValidListingId } from '../utils/favoriteValidation'
import { useAuth } from './AuthContext'
import { FavoritesContext } from './FavoritesContext'

const EMPTY_SET = new Set()

export function FavoritesProvider({ children }) {
  const { isAuthenticated, userProfile, getIdToken } = useAuth()
  const isRenter = Boolean(isAuthenticated && userProfile?.role === 'renter')
  const ownerKey = isRenter ? userProfile.id : ''

  const [state, setState] = useState({
    ownerKey: '',
    ids: new Set(),
    loading: false,
    error: '',
  })
  const [pendingIds, setPendingIds] = useState(() => new Set())
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    if (!ownerKey) {
      return undefined
    }

    let cancelled = false

    async function loadIds() {
      setState((prev) => ({
        ownerKey,
        ids: prev.ownerKey === ownerKey ? prev.ids : new Set(),
        loading: true,
        error: '',
      }))
      try {
        const token = await getIdToken()
        if (!token || cancelled) return
        const ids = await fetchFavoriteIds(token)
        if (!cancelled) {
          setState({
            ownerKey,
            ids: new Set(ids),
            loading: false,
            error: '',
          })
        }
      } catch (err) {
        if (!cancelled) {
          setState({
            ownerKey,
            ids: new Set(),
            loading: false,
            error: err?.message || 'Could not load saved listings.',
          })
        }
      }
    }

    loadIds()
    return () => {
      cancelled = true
    }
  }, [ownerKey, getIdToken, reloadTick])

  const activeIds = ownerKey && state.ownerKey === ownerKey ? state.ids : EMPTY_SET

  const isFavorited = useCallback(
    (listingId) => Boolean(ownerKey && activeIds.has(String(listingId))),
    [ownerKey, activeIds],
  )

  const isPending = useCallback(
    (listingId) => pendingIds.has(String(listingId)),
    [pendingIds],
  )

  const markPending = useCallback((id, active) => {
    setPendingIds((prev) => {
      const next = new Set(prev)
      if (active) {
        next.add(id)
      } else {
        next.delete(id)
      }
      return next
    })
  }, [])

  const applyIdChange = useCallback((id, saved) => {
    setState((prev) => {
      if (!prev.ownerKey) return prev
      const next = new Set(prev.ids)
      if (saved) {
        next.add(id)
      } else {
        next.delete(id)
      }
      return { ...prev, ids: next }
    })
  }, [])

  const toggleFavorite = useCallback(
    async (listingId) => {
      const id = String(listingId || '').trim()
      if (!isRenter || !isValidListingId(id)) {
        throw new Error('Unable to save this listing right now.')
      }
      if (pendingIds.has(id)) {
        return { saved: activeIds.has(id), skipped: true }
      }

      const wasSaved = activeIds.has(id)
      markPending(id, true)

      try {
        const token = await getIdToken()
        if (!token) {
          throw new Error('Please log in again to update your favourites.')
        }

        if (wasSaved) {
          try {
            await removeFavorite(token, id)
          } catch (err) {
            if (err?.status !== 404) {
              throw err
            }
          }
          applyIdChange(id, false)
          return { saved: false, skipped: false }
        }

        try {
          await addFavorite(token, id)
        } catch (err) {
          // Treat duplicate conflict (e.g. saved in another tab) as saved.
          if (err?.status !== 409) {
            throw err
          }
        }
        applyIdChange(id, true)
        return { saved: true, skipped: false }
      } finally {
        markPending(id, false)
      }
    },
    [isRenter, pendingIds, activeIds, markPending, getIdToken, applyIdChange],
  )

  const notifyFavoriteRemoved = useCallback(
    (listingId) => {
      applyIdChange(String(listingId || '').trim(), false)
    },
    [applyIdChange],
  )

  const refreshFavoriteIds = useCallback(() => {
    if (ownerKey) {
      setReloadTick((prev) => prev + 1)
    }
  }, [ownerKey])

  const value = useMemo(
    () => ({
      favoriteIds: activeIds,
      favoritesCount: ownerKey ? activeIds.size : 0,
      loading: ownerKey ? state.loading : false,
      error: ownerKey ? state.error : '',
      isFavorited,
      isPending,
      toggleFavorite,
      notifyFavoriteRemoved,
      refreshFavoriteIds,
    }),
    [
      activeIds,
      ownerKey,
      state.loading,
      state.error,
      isFavorited,
      isPending,
      toggleFavorite,
      notifyFavoriteRemoved,
      refreshFavoriteIds,
    ],
  )

  return (
    <FavoritesContext.Provider value={value}>
      {children}
    </FavoritesContext.Provider>
  )
}
