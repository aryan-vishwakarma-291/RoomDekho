import { Router } from 'express'
import {
  createEnquiry,
  getReceivedEnquiries,
  getSentEnquiries,
  updateEnquiryStatus,
} from '../controllers/enquiryController.js'
import { authenticate, requireRole } from '../middleware/authorization.js'
import { enquiryWriteLimiter } from '../middleware/rateLimit.js'

const router = Router()

// Renter-only endpoints
router.post('/', enquiryWriteLimiter, ...authenticate, requireRole('renter'), createEnquiry)
router.get('/sent', ...authenticate, requireRole('renter'), getSentEnquiries)

// Owner-only endpoints
router.get('/received', ...authenticate, requireRole('owner'), getReceivedEnquiries)
router.patch('/:id/status', ...authenticate, requireRole('owner'), updateEnquiryStatus)

export default router
