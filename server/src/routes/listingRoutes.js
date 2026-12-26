import { Router } from 'express'
import {
  createListing,
  deleteListing,
  deleteListingImage,
  getListingById,
  getListings,
  getMyListings,
  requireListingOwner,
  updateListing,
  updateListingAvailability,
  uploadListingImages,
} from '../controllers/listingController.js'
import { authenticate, requireRole } from '../middleware/authorization.js'
import { listingWriteLimiter } from '../middleware/rateLimit.js'
import { handleListingImageUpload } from '../middleware/upload.js'

const router = Router()

// Public discovery routes
router.get('/', getListings)

// Owner-only management routes (mount /mine before /:id)
router.get('/mine', ...authenticate, requireRole('owner'), getMyListings)
router.post('/', listingWriteLimiter, ...authenticate, requireRole('owner'), createListing)

// Public detail route
router.get('/:id', getListingById)

// Listing-owner-only image upload & removal routes
// Verify ownership BEFORE Multer buffers uploaded files into memory.
router.post(
  '/:id/images',
  listingWriteLimiter,
  ...authenticate,
  requireRole('owner'),
  requireListingOwner,
  handleListingImageUpload,
  uploadListingImages,
)
router.delete(
  '/:id/images',
  ...authenticate,
  requireRole('owner'),
  deleteListingImage,
)

// Listing-owner-only write routes
router.patch('/:id', ...authenticate, requireRole('owner'), updateListing)
router.patch(
  '/:id/availability',
  ...authenticate,
  requireRole('owner'),
  updateListingAvailability,
)
router.delete('/:id', ...authenticate, requireRole('owner'), deleteListing)

export default router
