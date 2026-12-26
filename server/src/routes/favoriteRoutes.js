import { Router } from 'express'
import {
  addFavorite,
  getFavoriteIds,
  getFavorites,
  removeFavorite,
} from '../controllers/favoriteController.js'
import { authenticate, requireRole } from '../middleware/authorization.js'

const router = Router()

// All favourites endpoints are strictly authenticated and renter-only.
router.use(...authenticate, requireRole('renter'))

// Lightweight ID list for hydrating heart icons across discovery/detail views.
router.get('/ids', getFavoriteIds)

router.get('/', getFavorites)
router.post('/:listingId', addFavorite)
router.delete('/:listingId', removeFavorite)

export default router
