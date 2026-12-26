import { Router } from 'express'
import {
  deleteListingPermanently,
  getListings,
  getReports,
  getStats,
  getUsers,
  updateListingModeration,
  updateReport,
  updateUserStatus,
} from '../controllers/adminController.js'
import { authenticate, requireRole } from '../middleware/authorization.js'

const router = Router()

// Every admin route strictly requires verified auth + MongoDB role === 'admin'.
router.use(...authenticate, requireRole('admin'))

router.get('/stats', getStats)

router.get('/users', getUsers)
router.patch('/users/:id/status', updateUserStatus)

router.get('/listings', getListings)
router.patch('/listings/:id/moderation', updateListingModeration)
router.delete('/listings/:id', deleteListingPermanently)

router.get('/reports', getReports)
router.patch('/reports/:id', updateReport)

export default router
